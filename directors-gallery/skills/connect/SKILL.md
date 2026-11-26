---
name: connect
description: >-
  Connect the directors.gallery library to this agent and check that it answers: run the setup command, which signs
  the member in once in the browser, then confirm the library's tools work. Use it right after the directors.gallery
  plugin is installed, when someone pastes "set up directors.gallery", when the directors-gallery tools are missing or
  say they need authentication, when they answer 401 (signed out, or the membership ran out) or 421 (the wrong
  address), or when someone asks how to set up or renew their directors.gallery access.
---

# Connect directors.gallery

The library is a members' MCP server at `https://directors.gallery/mcp` (Streamable HTTP). It signs members in with
OAuth 2.1, so nobody copies a token: the member signs in once in their browser and presses Allow.

## 1. Run the setup command

```bash
npx -y directors-gallery@latest setup
```

Run it yourself, with a timeout of at least five minutes: it waits while the member signs in. It:

1. installs or updates this plugin in the agent it runs in (Claude Code, Codex);
2. opens directors.gallery's sign-in in the member's browser and prints the link too. Tell the member to sign in
   there (or join the Directors Club from that page) and press **Allow**. The page names where it sends them back:
   this computer;
3. keeps the sign-in on this computer, where the plugin reads it and renews it by itself (Claude Code), or lets Codex
   sign in with its own window;
4. checks that the library answers, and says what to do next.

It's safe to run again: it skips what's done. `npx -y directors-gallery@latest status` says whether this computer is
signed in and the library answers.

If the command can't open a browser for the member (a remote machine, a sandbox), run
`npx -y directors-gallery@latest setup --remote`. Give the member the link it prints. After Allow, their browser tries
to load `http://127.0.0.1:8976/callback?…` and fails; that's expected. Ask them for the whole address from the address
bar, then run `npx -y directors-gallery@latest signin --callback "<that address>"`. The address holds a one-time code
that works for five minutes and only with this machine's sign-in.

If the sandbox blocks the network or writing to `~/.config`, ask the member to let the command run outside it.

## 2. Load the tools

A plugin's MCP tools arrive with a session. After setup, if the `directors-gallery` tools aren't there yet, ask the
member to start a new session (Claude Code: `/exit`, then `claude`, or a new chat in the app; Codex: a new chat).

## 3. Check it

Ask the library what it holds, for example with `list_films` or a `search` for "product reveal". It should name films
with their makers, and shots and recipes by id. Then hand over to the **launch-film** skill.

## Without the setup command

- **Claude Code:** `/mcp`, pick `plugin:directors-gallery:directors-gallery`, then **Authenticate**. Claude Code
  signs in with OAuth by itself.
- **Codex:** `codex mcp login directors-gallery`.
- **ChatGPT:** Settings → Apps → Create (developer mode on), with `https://directors.gallery/mcp` and OAuth.
- **Any other MCP client:** the URL above; it signs in with OAuth. A client without OAuth can send a member token as
  `Authorization: Bearer <token>`: the member copies it from the members section of the home page.

**Never ask for a token, a password or a code in the conversation, never echo one, and never write one into a file,
a repo or a shared config.** The setup command keeps the sign-in out of your sight on purpose. The callback address in
`--remote` is the one exception, because it's useless without this machine's half of the sign-in.

## When it fails

| Answer | Why | Fix |
|---|---|---|
| "Needs authentication", or 401 | Not signed in on this computer, or the membership ran out | Run the setup command again. |
| 421 | The client called another address, such as a preview deploy or a redirect | Use exactly `https://directors.gallery/mcp`. Members are admitted only there, and a client drops its sign-in on a redirect, so the server names the right address instead of redirecting. |
| No `directors-gallery` tools at all | The session started before the plugin, or its server is disabled | Start a new session; check the server is enabled in `/mcp` or the client's MCP settings. |
