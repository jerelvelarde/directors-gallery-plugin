#!/usr/bin/env node
// directors.gallery's setup command, written for an agent to run: `npx -y directors-gallery@latest setup`.
//
// It installs the directors.gallery plugin in the agent it runs in (Claude Code, Codex), signs the member in once in the
// browser with the site's OAuth (a loopback redirect and PKCE, RFC 8252), and leaves the sign-in where each client
// reads it:
// - Claude Code: ~/.config/directors-gallery/auth.json, read by this same file, copied beside it, which the plugin's
//   `headersHelper` runs (`node ~/.config/directors-gallery/cli.mjs headers`) and which renews the access token.
// - Codex: its own OAuth (`codex mcp login directors-gallery`), which keeps the tokens itself.
// No token is ever printed: the agent sees links and outcomes, never a credential.
//
// No dependencies, so npx starts it quickly. Node 18 or later.
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '0.3.1';
const MARKETPLACE = 'jerelvelarde/directors-gallery-plugin';
const PLUGIN = 'directors-gallery@directors-gallery';
const SERVER = 'directors-gallery';
const HOME = process.env.DIRECTORS_GALLERY_HOME || path.join(os.homedir(), '.config', 'directors-gallery');
const AUTH = path.join(HOME, 'auth.json');
const PENDING = path.join(HOME, 'pending.json');
const LOCK = path.join(HOME, 'refresh.lock');
const HELPER = path.join(HOME, 'cli.mjs');
const WAIT_MS = 5 * 60000; // how long setup waits for the member to sign in
const RENEW_MS = 5 * 60000; // renew an access token this long before it runs out

const argv = process.argv.slice(2);
const command = argv.find(a => !a.startsWith('-')) ?? 'help';
const flag = name => argv.includes(`--${name}`);
const option = name => { const i = argv.indexOf(`--${name}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null; };
const SITE = (option('site') || process.env.DIRECTORS_GALLERY_SITE || 'https://directors.gallery').replace(/\/+$/, '');
const RESOURCE = `${SITE}/mcp`;

const say = (...lines) => console.log(lines.join('\n'));
const b64url = buffer => buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const readJSON = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
function writePrivate(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(temp, file);
}
const have = bin => spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin], { stdio: 'ignore' }).status === 0;
const run = (bin, args) => {
  const result = spawnSync(bin, args, { encoding: 'utf8', timeout: 180000 });
  return { ok: result.status === 0, out: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() };
};

// ── The clients ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The agents to set up: --client, else the one this runs inside, else every one on the PATH. */
function clients() {
  const asked = option('client');
  if (asked) return asked.split(',').map(c => c.trim()).filter(Boolean);
  if (process.env.CLAUDECODE === '1' || process.env.CLAUDE_CODE_ENTRYPOINT) return ['claude'];
  if (Object.keys(process.env).some(key => key.startsWith('CODEX_'))) return ['codex'];
  return ['claude', 'codex'].filter(have);
}

function installClaude() {
  if (!have('claude')) return say('  Claude Code: the `claude` command isn’t on the PATH, so the plugin wasn’t installed.');
  const markets = run('claude', ['plugin', 'marketplace', 'list']);
  const added = /directors-gallery/.test(markets.out)
    ? run('claude', ['plugin', 'marketplace', 'update', 'directors-gallery'])
    : run('claude', ['plugin', 'marketplace', 'add', MARKETPLACE]);
  if (!added.ok) throw new Error(`Claude Code couldn’t add the marketplace ${MARKETPLACE}:\n${added.out}`);
  const installed = /directors-gallery@directors-gallery/.test(run('claude', ['plugin', 'list']).out);
  const result = installed ? run('claude', ['plugin', 'update', PLUGIN]) : run('claude', ['plugin', 'install', PLUGIN]);
  if (!result.ok) throw new Error(`Claude Code couldn’t install ${PLUGIN}:\n${result.out}`);
  say(`  Claude Code: the plugin is ${installed ? 'up to date' : 'installed'}.`);
}

function installCodex() {
  if (!have('codex')) return say('  Codex: the `codex` command isn’t on the PATH, so the plugin wasn’t installed.');
  const added = run('codex', ['plugin', 'marketplace', 'add', MARKETPLACE]);
  if (!added.ok && !/already/i.test(added.out)) throw new Error(`Codex couldn’t add the marketplace ${MARKETPLACE}:\n${added.out}`);
  const result = run('codex', ['plugin', 'add', PLUGIN]);
  if (!result.ok && !/already/i.test(result.out)) throw new Error(`Codex couldn’t install ${PLUGIN}:\n${result.out}`);
  say('  Codex: the plugin is installed.');
}

// ── Signing in (OAuth 2.1 with PKCE, through the browser) ─────────────────────────────────────────────────────────

async function getJSON(url, init) {
  const response = await fetch(url, init);
  const text = await response.text();
  let body = null;
  try { body = JSON.parse(text); } catch {}
  if (!response.ok) throw new Error(body?.error_description || body?.error || `${url} answered ${response.status}`);
  return body;
}

const metadata = () => getJSON(`${SITE}/.well-known/oauth-authorization-server`);

/** Registers this command as an OAuth client, builds the sign-in link and keeps what finishing it needs. */
async function beginSignIn(port) {
  const meta = await metadata();
  const redirect = `http://127.0.0.1:${port}/callback`;
  const client = await getJSON(meta.registration_endpoint, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      client_name: 'directors.gallery setup', client_uri: `https://github.com/${MARKETPLACE}`, redirect_uris: [redirect],
      grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none',
    }),
  });
  const verifier = b64url(randomBytes(32));
  const state = b64url(randomBytes(16));
  const link = new URL(meta.authorization_endpoint);
  for (const [key, value] of Object.entries({
    response_type: 'code', client_id: client.client_id, redirect_uri: redirect, state, scope: 'library', resource: RESOURCE,
    code_challenge: b64url(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256',
  })) link.searchParams.set(key, value);
  const pending = { site: SITE, issuer: meta.issuer, token_endpoint: meta.token_endpoint, client_id: client.client_id, redirect, verifier, state, at: Date.now() };
  writePrivate(PENDING, pending);
  return { pending, link: link.href };
}

/** Swaps the code in the address the browser came back to for tokens, and keeps them. */
async function finishSignIn(pending, address) {
  const back = new URL(address);
  const params = back.searchParams;
  if (params.get('error')) throw new Error(params.get('error_description') || `The sign-in was refused (${params.get('error')}).`);
  if (params.get('state') !== pending.state) throw new Error('That address belongs to another sign-in. Run setup again.');
  if (params.get('iss') && pending.issuer && params.get('iss') !== pending.issuer) throw new Error('That address came from another server.');
  const code = params.get('code');
  if (!code) throw new Error('That address has no sign-in code in it.');
  const tokens = await getJSON(pending.token_endpoint, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: pending.redirect, client_id: pending.client_id, code_verifier: pending.verifier, resource: `${pending.site}/mcp` }),
  });
  save(pending, tokens);
  fs.rmSync(PENDING, { force: true });
}

function save(base, tokens, previous = {}) {
  writePrivate(AUTH, {
    site: base.site, token_endpoint: base.token_endpoint, client_id: base.client_id,
    access_token: tokens.access_token, expires_at: Date.now() + (tokens.expires_in ?? 3600) * 1000,
    refresh_token: tokens.refresh_token ?? previous.refresh_token ?? null, signed_in_at: previous.signed_in_at ?? Date.now(),
  });
}

function openBrowser(url) {
  const [bin, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try { spawn(bin, args, { stdio: 'ignore', detached: true }).unref(); return true; } catch { return false; }
}

const DONE_PAGE = ok => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>directors.gallery</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#101010;color:#ededea;font:16px/1.5 Inter,system-ui,sans-serif">
<main style="max-width:28rem;padding:2rem"><p style="font-size:28px;font-weight:600;letter-spacing:-1.5px;margin:0 0 1rem">directors.gallery</p>
<p>${ok ? 'You’re signed in. Close this tab and go back to your agent.' : 'The sign-in didn’t finish. Go back to your agent: it says what happened.'}</p></main>`;

/** Signs in through the browser: opens the link (or prints it) and waits on the loopback address for the answer. */
async function signIn({ open = true } = {}) {
  const server = http.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { pending, link } = await beginSignIn(server.address().port);
  const opened = open && openBrowser(link);
  say(opened ? '  Your browser is open at directors.gallery’s sign-in. Sign in (or join the Directors Club there) and press Allow.'
    : '  Open this link to sign in to directors.gallery, then press Allow:', `  ${link}`,
  `  Waiting up to ${WAIT_MS / 60000} minutes for the sign-in…`);
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Nobody signed in within five minutes. Run setup again when you’re ready.')), WAIT_MS);
      server.on('request', async (request, response) => {
        const here = new URL(request.url, pending.redirect);
        if (here.pathname !== '/callback') { response.writeHead(404); response.end(); return; }
        try {
          await finishSignIn(pending, here.href);
          response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); response.end(DONE_PAGE(true));
          clearTimeout(timer); resolve();
        } catch (error) {
          response.writeHead(400, { 'content-type': 'text/html; charset=utf-8' }); response.end(DONE_PAGE(false));
          clearTimeout(timer); reject(error);
        }
      });
    });
  } finally {
    server.close();
    fs.rmSync(PENDING, { force: true }); // this sign-in lived in this process; only --remote needs it kept
  }
}

// ── The token: renewing it, and handing it to Claude Code ─────────────────────────────────────────────────────────

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/** The saved sign-in with an access token good for a while yet, renewed if needed; null if signed out. */
async function freshAuth() {
  let auth = readJSON(AUTH);
  if (!auth?.access_token) return null;
  if (auth.expires_at - Date.now() > RENEW_MS) return auth;
  if (!auth.refresh_token) return auth.expires_at > Date.now() ? auth : null;
  // One renewal at a time: the server revokes a sign-in whose old refresh token comes back (after a minute's grace).
  let lock = null;
  for (let tries = 0; tries < 50 && lock === null; tries++) {
    try { lock = fs.openSync(LOCK, 'wx'); } catch {
      const age = Date.now() - (fs.statSync(LOCK, { throwIfNoEntry: false })?.mtimeMs ?? 0);
      if (age > 30000) fs.rmSync(LOCK, { force: true }); else await sleep(100);
    }
  }
  try {
    auth = readJSON(AUTH); // another process may have renewed it while this one waited
    if (auth?.access_token && auth.expires_at - Date.now() > RENEW_MS) return auth;
    const tokens = await getJSON(auth.token_endpoint, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: auth.refresh_token, client_id: auth.client_id, resource: `${auth.site}/mcp` }),
    });
    save(auth, tokens, auth);
    return readJSON(AUTH);
  } catch (error) {
    process.stderr.write(`directors.gallery: couldn’t renew the sign-in (${error.message}). Run \`npx -y directors-gallery@latest setup\` again.\n`);
    return auth?.expires_at > Date.now() ? auth : null;
  } finally {
    if (lock !== null) { fs.closeSync(lock); fs.rmSync(LOCK, { force: true }); }
  }
}

/** For Claude Code's headersHelper: the Authorization header as JSON, or {} so it falls back to its own sign-in. */
async function headers() {
  const auth = await freshAuth().catch(() => null);
  process.stdout.write(JSON.stringify(auth ? { Authorization: `Bearer ${auth.access_token}` } : {}));
}

/** Copies this file beside the sign-in, where the plugin's headersHelper runs it. */
function installHelper() {
  fs.mkdirSync(HOME, { recursive: true, mode: 0o700 });
  fs.copyFileSync(fileURLToPath(import.meta.url), HELPER);
  fs.chmodSync(HELPER, 0o700);
}

/** Asks the library who it is, with the saved sign-in: the server's own summary, or why it failed. */
async function checkLibrary(auth) {
  const call = (id, method, params = {}) => getJSON(`${auth.site}/mcp`, {
    method: 'POST',
    headers: { authorization: `Bearer ${auth.access_token}`, 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  });
  const init = await call(1, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'directors-gallery-setup', version: VERSION } });
  const list = await call(2, 'tools/list');
  const films = /(\d+)\s+films/.exec(init?.result?.instructions ?? '')?.[1];
  return `${films ? `${films} films, ` : ''}${list?.result?.tools?.length ?? 0} tools`;
}

// ── Commands ───────────────────────────────────────────────────────────────────────────────────────────────────────

async function setup() {
  const which = clients();
  say(`directors.gallery setup ${VERSION}`, '');
  if (!which.length) {
    say('No Claude Code or Codex here. In any other MCP client, add https://directors.gallery/mcp as a Streamable HTTP server:',
      'it signs you in with OAuth by itself. ChatGPT: Settings → Apps → Create, with that address.');
    return;
  }
  say('1. The plugin (the library’s MCP server, plus five skills: best-practices, search, launch-film, storyboard, connect)');
  if (!flag('skip-install')) for (const client of which) (client === 'codex' ? installCodex : installClaude)();
  say('', '2. Signing in');
  if (which.includes('claude')) {
    if (flag('remote')) return remote();
    const current = await freshAuth().catch(() => null);
    if (current && !flag('again')) say('  Already signed in on this machine.');
    else await signIn({ open: !flag('no-open') });
    installHelper();
    say('  Claude Code: the plugin reads this sign-in and renews it by itself.');
  }
  if (which.includes('codex') && have('codex')) {
    say('  Codex signs in with its own window: approve it there too.');
    const login = spawnSync('codex', ['mcp', 'login', SERVER, ...(flag('no-open') ? ['--no-browser'] : [])], { stdio: 'inherit' });
    if (login.status !== 0) say('  Codex didn’t finish signing in. Run `codex mcp login directors-gallery` to try again.');
  }
  say('', '3. Checking the library');
  const auth = await freshAuth().catch(() => null);
  if (auth) {
    try { say(`  Connected: ${await checkLibrary(auth)}.`); }
    catch (error) { say(`  The library didn’t answer: ${error.message}`); }
  } else if (which.includes('claude')) say('  Not signed in.');
  say('', 'Done.', '',
    'For the agent: the plugin’s tools arrive with the next session. Ask the member to start a new one (in Claude Code:',
    '/exit, then `claude`, or a new chat in the app; in Codex: a new chat), then ask what launch film they’re making.',
    'Read the best-practices skill first: what the library can and can’t do, and which skill fits. launch-film makes the',
    'film (the idea first, then structure, references, moodboard, timing, sound and check_plan) and storyboard draws it',
    'as a timed board. If the tools ever answer 401, run `npx -y directors-gallery@latest setup` again.');
}

/** Sign-in for a machine whose browser can't reach this one: print the link, then finish with the address it lands on. */
async function remote() {
  const { link } = await beginSignIn(8976);
  say('  This machine can’t open a browser for the member, so the sign-in goes in two steps:',
    '  1. The member opens this link, signs in and presses Allow:', `     ${link}`,
    '  2. Their browser then tries to load http://127.0.0.1:8976/callback?… and fails. That’s expected: they copy the',
    '     whole address from the address bar and give it to you, and you run:',
    '     npx -y directors-gallery@latest signin --callback "<that address>"',
    '  The address holds a one-time code that works for five minutes, only with this machine’s sign-in.');
}

async function signinCommand() {
  const callback = option('callback');
  if (callback) {
    const pending = readJSON(PENDING);
    if (!pending) throw new Error('No sign-in was started on this machine. Run setup --remote first.');
    await finishSignIn(pending, callback);
  } else await signIn({ open: !flag('no-open') });
  installHelper();
  say('Signed in.');
}

async function status() {
  const auth = readJSON(AUTH);
  say(`directors.gallery ${VERSION}`);
  if (!auth) say('Not signed in on this machine. Run `npx -y directors-gallery@latest setup`.');
  else {
    const fresh = await freshAuth().catch(() => null);
    say(`Signed in at ${auth.site} since ${new Date(auth.signed_in_at).toLocaleString()}${fresh ? '' : ', but the sign-in has run out: run setup again'}.`);
    if (fresh) {
      try { say(`The library answers: ${await checkLibrary(fresh)}.`); } catch (error) { say(`The library didn’t answer: ${error.message}`); }
    }
  }
  if (have('claude')) say(`Claude Code: the plugin is ${/directors-gallery@directors-gallery/.test(run('claude', ['plugin', 'list']).out) ? 'installed' : 'not installed'}.`);
  if (have('codex')) {
    const line = run('codex', ['mcp', 'list']).out.split('\n').find(l => l.startsWith(SERVER));
    say(`Codex: ${line ? line.replace(/\s{2,}/g, ' · ') : 'no directors-gallery server'}.`);
  }
}

/**
 * Downloads stills the library linked (its answers print a link beside each one) into a folder, with this machine's
 * sign-in, for a storyboard the member keeps locally. Only the site's own addresses: the token never goes elsewhere.
 * The folder gets a .gitignore, because the stills are other people's frames, for study.
 */
async function stills() {
  const [, dir, ...links] = argv.filter(a => !a.startsWith('--') && a !== option('site'));
  if (!dir || !links.length) throw new Error('Usage: directors-gallery stills <folder> <link> [<link> …]');
  const auth = await freshAuth();
  if (!auth) throw new Error('Not signed in on this machine: run `npx -y directors-gallery@latest setup` first, or leave the board’s stills as links.');
  const site = new URL(auth.site).origin;
  fs.mkdirSync(dir, { recursive: true });
  const ignore = path.join(dir, '.gitignore');
  if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '# Stills from directors.gallery: other people\'s frames, for study. Keep them out of git and out of anything you publish.\n*\n');
  let saved = 0;
  for (const link of links) {
    let url;
    try { url = new URL(link); } catch { say(`  Skipped ${link}: not a link.`); continue; }
    if (url.origin !== site) { say(`  Skipped ${link}: only ${site} links are fetched with your sign-in.`); continue; }
    const name = url.pathname.split('/').filter(Boolean).slice(-2).join('-').replace(/[^\w.-]+/g, '-');
    if (!/\.(jpe?g|webp|png)$/i.test(name)) { say(`  Skipped ${link}: not a still.`); continue; }
    const response = await fetch(url, { headers: { authorization: `Bearer ${auth.access_token}` }, redirect: 'manual' });
    if (!response.ok) { say(`  Skipped ${link}: the site answered ${response.status}.`); continue; }
    fs.writeFileSync(path.join(dir, name), Buffer.from(await response.arrayBuffer()));
    say(`  ${path.join(dir, name)}`);
    saved++;
  }
  say(`Saved ${saved} of ${links.length} stills in ${dir} (git-ignored).`);
  if (!saved) process.exitCode = 1;
}

function signout() {
  fs.rmSync(AUTH, { force: true });
  fs.rmSync(PENDING, { force: true });
  say('Signed out on this machine (Claude Code). Codex keeps its own: `codex mcp logout directors-gallery`.');
}

const HELP = `directors.gallery ${VERSION}: the directors.gallery library for your agent.

  npx -y directors-gallery@latest setup     Install the plugin in Claude Code and Codex, sign in once in the browser,
                                            and check the library answers. Run it again any time: it skips what's done.
      --client claude,codex                 Only these agents (default: the one it runs in, else every one installed)
      --no-open                             Print the sign-in link instead of opening the browser
      --remote                              For a machine without a browser: print the link, finish with signin --callback
  npx directors-gallery signin [--callback <address>]
  npx directors-gallery status              Signed in? Plugin installed? Does the library answer?
  npx directors-gallery stills <folder> <link>…   Download stills the library linked, for a local storyboard
  npx directors-gallery signout

  https://directors.gallery/docs/mcp`;

const COMMANDS = { setup, signin: signinCommand, login: signinCommand, status, stills, signout, logout: signout, headers, help: () => say(HELP), version: () => say(VERSION) };
const chosen = COMMANDS[command] ?? COMMANDS.help;
Promise.resolve(chosen()).catch(error => {
  if (command === 'headers') { process.stdout.write('{}'); return; }
  console.error(`\n${error.message}`);
  process.exitCode = 1;
});
