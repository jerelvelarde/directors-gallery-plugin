// Checks every plugin folder here against the two formats it ships in: the portable Agent Plugins 1.0.0 manifest and
// MCP config that ChatGPT and Codex read (with OpenAI's listing limits), and the Claude Code manifest and MCP config.
// Both describe one plugin, so their identities and servers must agree. Run with `node --test plugins/plugins.test.mjs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = HERE; // the marketplaces sit beside the plugins: this folder is the public repo's root
const PLUGIN_SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
const MCP_SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json';
const NAME = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const plugins = fs.readdirSync(HERE, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(HERE, d.name, 'plugin.json')))
  .map((d) => path.join(HERE, d.name));

/** Keys of `obj` outside `allowed`. */
const extra = (obj, allowed) => Object.keys(obj).filter((k) => !allowed.includes(k));

/** A `./` path that stays inside the plugin and exists. */
function local(dir, p, what) {
  assert.match(p, /^\.\//, `${what} starts with ./`);
  const abs = path.resolve(dir, p);
  assert.ok(abs.startsWith(dir + path.sep), `${what} stays inside the plugin`);
  assert.ok(fs.existsSync(abs), `${what} exists: ${p}`);
  return abs;
}

/** Width and height of a PNG, from its IHDR chunk. */
function pngSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('latin1', 1, 4), 'PNG', `${path.basename(file)} is a PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

/** WCAG contrast ratio of two #RRGGBB colours. */
function contrast(a, b) {
  const lum = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, bl] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** A SKILL.md's front matter: plain `key: value` lines and folded `key: >-` blocks. */
function frontMatter(file) {
  const m = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, `${file} starts with front matter`);
  const out = {};
  let key = null;
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z][\w-]*):\s*(.*)$/);
    if (kv) { key = kv[1]; out[key] = /^[>|]-?$/.test(kv[2]) ? '' : kv[2]; continue; }
    if (key && /^\s+\S/.test(line)) out[key] = `${out[key]} ${line.trim()}`.trim();
  }
  return out;
}

test('there is at least one plugin', () => assert.ok(plugins.length > 0));

for (const dir of plugins) {
  const id = path.basename(dir);
  const manifest = read(path.join(dir, 'plugin.json'));
  const openai = manifest.extensions?.['com.openai'] ?? {};
  const ui = openai.interface ?? {};

  test(`${id}: plugin.json is an Agent Plugins 1.0.0 manifest`, () => {
    assert.equal(manifest.$schema, PLUGIN_SCHEMA);
    assert.match(manifest.name, NAME);
    assert.ok(manifest.name.length <= 64);
    assert.equal(manifest.name, id, 'the folder is named after the plugin');
    assert.deepEqual(extra(manifest, ['$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'extensions']), []);
    assert.deepEqual(extra(manifest.author ?? {}, ['name', 'email', 'url']), []);
    for (const k of ['version', 'description', 'homepage']) assert.equal(typeof manifest[k], 'string', k);
    assert.match(manifest.version, /^\d+\.\d+\.\d+$/, 'a semantic version');
    assert.ok(manifest.keywords.every((k) => typeof k === 'string') && manifest.keywords.length <= 25);
    for (const v of Object.values(manifest.extensions ?? {})) assert.equal(typeof v, 'object');
  });

  test(`${id}: mcp.json is an Agent Plugins 1.0.0 MCP config`, () => {
    const mcp = read(path.join(dir, 'mcp.json'));
    assert.equal(mcp.$schema, MCP_SCHEMA);
    assert.deepEqual(extra(mcp, ['$schema', 'mcpServers']), []);
    for (const [name, s] of Object.entries(mcp.mcpServers)) {
      // No `extensions` on a server: the schema forbids it, and Codex 0.166 drops a server that has one.
      if (s.type === 'stdio') assert.deepEqual(extra(s, ['type', 'command', 'args', 'env', 'cwd']), [], name);
      else {
        assert.ok(['streamable-http', 'sse'].includes(s.type), `${name}: a known transport`);
        assert.deepEqual(extra(s, ['type', 'url', 'headers']), [], name);
        assert.match(s.url, /^https:\/\/[^@#]+$/, `${name}: an https URL without credentials or fragment`);
        assert.equal(Object.keys(s.headers ?? {}).length, 0, `${name}: no headers (they're literal, and the public directory rejects them)`);
      }
    }
  });

  test(`${id}: OpenAI's listing fits its limits`, () => {
    const within = (k, n) => { assert.equal(typeof ui[k], 'string', k); assert.ok(ui[k].length > 0 && ui[k].length <= n, `${k} is 1–${n} characters`); };
    within('displayName', 30);
    within('shortDescription', 30);
    within('longDescription', 4000);
    within('developerName', 80);
    within('category', 80);
    assert.ok(Array.isArray(ui.capabilities) && ui.capabilities.length <= 20 && ui.capabilities.every((c) => c.length <= 120));
    const prompts = [].concat(ui.defaultPrompt ?? []);
    assert.ok(prompts.length <= 3 && prompts.every((p) => p.length <= 128) && new Set(prompts).size === prompts.length);
    assert.match(ui.websiteURL, /^https:\/\//);
    assert.match(ui.brandColor, /^#[0-9A-Fa-f]{6}$/);
    assert.ok(contrast(ui.brandColor, '#FFFFFF') >= 2, 'brandColor has 2:1 contrast on white');
    if (ui.brandColorDark) assert.ok(contrast(ui.brandColorDark, '#212121') >= 2, 'brandColorDark has 2:1 contrast on #212121');
    for (const k of ['composerIcon', 'logo']) {
      const file = local(dir, ui[k], k);
      const [w, h] = pngSize(file);
      assert.ok(w === h && w >= 48 && w <= 4096, `${k} is square, 48–4096 px`);
    }
    if (openai.onboardingSkill) {
      local(dir, openai.onboardingSkill, 'onboardingSkill');
      assert.match(openai.onboardingSkill, /^\.\/skills\/[^/]+\/SKILL\.md$/);
    }
  });

  test(`${id}: the Claude Code manifest describes the same plugin`, () => {
    const claude = read(path.join(dir, '.claude-plugin', 'plugin.json'));
    for (const k of ['name', 'version', 'description', 'homepage']) assert.equal(claude[k], manifest[k], k);
    assert.deepEqual(claude.author, manifest.author);
    for (const [key, opt] of Object.entries(claude.userConfig ?? {})) {
      assert.match(key, /^[A-Za-z_]\w*$/);
      assert.deepEqual(extra(opt, ['type', 'title', 'description', 'required', 'default', 'options', 'multiple', 'sensitive', 'min', 'max']), [], key);
    }
  });

  test(`${id}: both MCP configs declare the same servers`, () => {
    const portable = read(path.join(dir, 'mcp.json')).mcpServers;
    const claudeFile = path.join(dir, '.mcp.json');
    const claude = read(claudeFile).mcpServers;
    assert.deepEqual(Object.keys(claude).sort(), Object.keys(portable).sort());
    for (const [name, s] of Object.entries(portable)) {
      if (s.type === 'stdio') continue;
      assert.equal(claude[name].url, s.url, `${name}: the same URL`);
      assert.equal(claude[name].type, s.type === 'sse' ? 'sse' : 'http', `${name}: the matching Claude Code transport`);
    }
    const declared = Object.keys(read(path.join(dir, '.claude-plugin', 'plugin.json')).userConfig ?? {});
    for (const [, key] of fs.readFileSync(claudeFile, 'utf8').matchAll(/\$\{user_config\.(\w+)\}/g)) {
      assert.ok(declared.includes(key), `.mcp.json uses user_config.${key}, which the manifest declares`);
    }
  });

  test(`${id}: every skill has valid front matter and its files`, () => {
    const skills = fs.readdirSync(path.join(dir, 'skills'), { withFileTypes: true }).filter((d) => d.isDirectory());
    assert.ok(skills.length > 0);
    for (const s of skills) {
      const file = path.join(dir, 'skills', s.name, 'SKILL.md');
      const fm = frontMatter(file);
      assert.equal(fm.name, s.name, `${s.name}: name matches its folder`);
      assert.match(fm.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      assert.ok(fm.description && fm.description.length <= 1024, `${s.name}: a description of at most 1024 characters`);
      for (const [, ref] of fs.readFileSync(file, 'utf8').matchAll(/`((?:references|assets|scripts)\/[^`\s]+)`/g)) {
        assert.ok(fs.existsSync(path.join(dir, 'skills', s.name, ref)), `${s.name}: ${ref} exists`);
      }
    }
  });
}

test('the Claude Code marketplace lists every plugin', () => {
  const m = read(path.join(ROOT, '.claude-plugin', 'marketplace.json'));
  assert.ok(m.name && m.owner?.name);
  assert.deepEqual(m.plugins.map((p) => p.name).sort(), plugins.map((d) => path.basename(d)).sort());
  for (const p of m.plugins) {
    const claude = read(path.join(ROOT, p.source, '.claude-plugin', 'plugin.json'));
    assert.equal(claude.name, p.name);
  }
});

test('the ChatGPT and Codex marketplace lists every plugin', () => {
  const m = read(path.join(ROOT, '.agents', 'plugins', 'marketplace.json'));
  assert.ok(m.name && m.interface?.displayName);
  assert.deepEqual(m.plugins.map((p) => p.name).sort(), plugins.map((d) => path.basename(d)).sort());
  for (const p of m.plugins) {
    assert.equal(p.source.source, 'local');
    assert.match(p.source.path, /^\.\//);
    assert.equal(read(path.join(ROOT, p.source.path, 'plugin.json')).name, p.name);
    assert.ok(['AVAILABLE', 'INSTALLED_BY_DEFAULT', 'NOT_AVAILABLE'].includes(p.policy.installation));
    assert.match(p.policy.authentication, /^[A-Z_]+$/);
    assert.ok(p.category);
  }
});

test('the setup command ships with the same version, and the helper path is where it puts itself', () => {
  const pkg = read(path.join(ROOT, 'package.json'));
  assert.equal(pkg.name, 'directors-gallery');
  const cli = fs.readFileSync(path.join(ROOT, pkg.bin['directors-gallery']), 'utf8');
  assert.match(cli, /^#!\/usr\/bin\/env node/);
  assert.equal(/const VERSION = '([^']+)'/.exec(cli)?.[1], pkg.version, 'the command prints the package version');
  for (const dir of plugins) {
    assert.equal(read(path.join(dir, 'plugin.json')).version, pkg.version, `${path.basename(dir)} is released with the command`);
    for (const [name, server] of Object.entries(read(path.join(dir, '.mcp.json')).mcpServers)) {
      if (!server.headersHelper) continue;
      // Claude Code 2.1 drops a plugin server whose helper has $VAR or ${VAR} in it; a path from ~ works.
      assert.doesNotMatch(server.headersHelper, /\$/, `${name}: no variables in the helper`);
      assert.equal(server.headersHelper, 'node ~/.config/directors-gallery/cli.mjs headers', `${name}: the helper is the command's own copy`);
      assert.match(cli, /path\.join\(os\.homedir\(\), '\.config', 'directors-gallery'\)/, 'the command copies itself to ~/.config/directors-gallery');
    }
  }
});
