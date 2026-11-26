---
name: connect
description: >-
  Connect the directors.gallery library to this agent and check that it answers: get a member token, put it where this
  client keeps credentials, and confirm the library's tools work. Use it right after the directors.gallery plugin is
  installed, when the directors-gallery tools are missing, when they answer 401 (no token, or it ran out) or 421 (the
  wrong address), or when someone asks how to set up or renew their directors.gallery access.
---

# Connect directors.gallery

The library is a members' MCP server at `https://directors.gallery/mcp` (Streamable HTTP). It takes a member token as
`Authorization: Bearer <token>`.

**The token is the member's secret.** It also opens the members' stills and film copies. Never ask for it in the
conversation, never echo it, and never write it into a file, a repo or a shared config. The person enters it in their
client's own credential prompt or keeps it in an environment variable that they set themselves.

## 1. Get a token

1. Open https://directors.gallery/access. The password there makes you a member for 30 days. Without one, join the
   Directors Club from the same page.
2. On the home page, the members section shows a ready-made connect command with your own token in it. The token is
   the part after `Bearer`.

The token lasts as long as the access does. When it runs out, sign in again and copy a fresh one.

## 2. Put it where this client keeps it

- **Claude Code:** enabling the plugin asks for the *directors.gallery member token* and keeps it in the system's
  secure storage. To replace an expired token, run `/plugin`, select directors-gallery on the **Installed** tab and
  choose **Configure options**.
- **Codex (CLI, IDE and the ChatGPT desktop app):** a plugin can't hand Codex a member token yet, so swap the plugin's
  server for one that reads the token from an environment variable. Add this to `~/.codex/config.toml` (if the plugin
  came from another marketplace, change the part after `@` to that marketplace's name):

  ```toml
  [plugins."directors-gallery@directors-gallery".mcp_servers.directors-gallery]
  enabled = false

  [mcp_servers.directors-gallery]
  url = "https://directors.gallery/mcp"
  bearer_token_env_var = "DIRECTORS_GALLERY_TOKEN"
  ```

  Then the person sets `DIRECTORS_GALLERY_TOKEN` in their shell profile themselves and restarts Codex. `codex mcp
  list` should show the server with "Bearer token" auth. You may write the TOML; leave the token itself to them.
- **ChatGPT on the web:** the plugin's skills load, but ChatGPT signs in to MCP servers with OAuth, which the members'
  server doesn't offer yet, so the library's tools can't be connected there. The **launch-film** skill still works as
  guidance; say plainly that the tools are missing.
- **Any other MCP client:** the URL above, plus an `Authorization` header with `Bearer ` and the token.

## 3. Check it

Ask the library what it holds, for example with `list_films` or a `search` for "product reveal". It should name films
with their makers, and shots and recipes by id. Then hand over to the **launch-film** skill.

## When it fails

| Answer | Why | Fix |
|---|---|---|
| 401 | No token, or it ran out | Sign in at /access again and enter the fresh token (step 2). |
| 421 | The client called another address, such as a preview deploy or a redirect | Use exactly `https://directors.gallery/mcp`. Members are admitted only there, and a client drops the token on a redirect, so the server names the right address instead of redirecting. |
| No `directors-gallery` tools at all | The plugin's MCP server is disabled, or the client hasn't reloaded | Enable the server in the client's plugin or MCP settings and start a new conversation. |
