# directors.gallery for your agent

[directors.gallery](https://directors.gallery) takes great launch films apart, shot by shot: picture, motion, sound and
story. This plugin connects Claude Code, Codex and ChatGPT to the members' library and teaches them to use it the way a
director would: write the promise and the one moment, pick films to study, build a moodboard from their stills, time a
transition from a recipe, find the sound for a beat, and check the cut list before you render.

It needs a membership of the [Directors Club](https://directors.gallery/access): the library's tools answer only to a
member token.

## Install

### Claude Code

```bash
claude plugin marketplace add jerelvelarde/directors-gallery-plugin
```

```bash
claude plugin install directors-gallery@directors-gallery
```

Claude Code asks for your member token when it enables the plugin, and keeps it in your system's secure storage. Or
inside Claude Code: `/plugin marketplace add jerelvelarde/directors-gallery-plugin`, then `/plugin install
directors-gallery@directors-gallery`.

### Codex

```bash
codex plugin marketplace add jerelvelarde/directors-gallery-plugin
```

```bash
codex plugin add directors-gallery@directors-gallery
```

That brings the skills. Codex can't take a member token from a plugin yet, so the library's server reads it from an
environment variable instead: the plugin's **connect** skill has the lines for `~/.codex/config.toml`, or ask Codex to
"connect directors.gallery".

### ChatGPT

The skills work on the web too. ChatGPT signs in to MCP servers with OAuth, which the members' server doesn't offer
yet, so the library's tools aren't there for now.

## Your member token

Sign in at https://directors.gallery/access. The members section then shows your token. It lasts as long as your
access, up to 30 days; when it runs out, sign in again and enter the fresh one (in Claude Code: `/plugin`, select
directors-gallery on the **Installed** tab, **Configure options**).

Keep the token out of chats, files and repos: it also opens the members' stills and film copies.

## What's inside

- **launch-film**: the idea first (the promise, five hooks, what reached people, a turn and a payoff), then seven jobs
  from structure to a checked cut list, and the rules every answer follows: the frames win over the notes, credit the
  maker, keep the stills out of anything you publish, and reach isn't craft.
- **connect**: getting the token into each client, checking the connection, and what 401 and 421 mean. ChatGPT and
  Codex run it as the plugin's onboarding.
- The `directors-gallery` MCP server at `https://directors.gallery/mcp`: tools to search the films, look at their
  stills, plan a structure, build a move and check a draft. `directors-gallery/skills/launch-film/references/tools.md`
  lists them.

The full guide, with the library's real answers, is at https://directors.gallery/docs/mcp.

## How it's built

One folder carries both plugin formats over the same `skills/` and `assets/`:

| File | Read by | Holds |
|---|---|---|
| `directors-gallery/plugin.json` | ChatGPT, Codex and other [Agent Plugins](https://agent-plugins.org) 1.0.0 clients | Identity, plus OpenAI's listing under `extensions.com.openai` |
| `directors-gallery/mcp.json` | the same | The server as `streamable-http` |
| `directors-gallery/.claude-plugin/plugin.json` | Claude Code | Identity, plus the member token as a sensitive `userConfig` |
| `directors-gallery/.mcp.json` | Claude Code | The server as `http`, with the token as a bearer header |

The marketplaces, both named `directors-gallery`, are `.claude-plugin/marketplace.json` (Claude Code) and
`.agents/plugins/marketplace.json` (ChatGPT and Codex).

Why Codex and ChatGPT can't take the token from the plugin: OpenAI's docs declare a bearer token as
`extensions["com.openai"].auth` on the server, but Codex 0.166 drops a server declared that way and the Agent Plugins
schema doesn't allow the block, so `mcp.json` leaves it out. OAuth on the members' server will remove the token step
in every client.

### Check it

```bash
node --test plugins.test.mjs
```

```bash
claude plugin validate .
```

The test checks both manifests against their formats and each other, OpenAI's listing limits, and the skills' front
matter. This repo is published from directors.gallery's main repo, so send changes as issues rather than pull requests.
