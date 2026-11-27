# directors.gallery for your agent

[directors.gallery](https://directors.gallery) takes great launch films apart, shot by shot: picture, motion, sound and
story. This plugin connects Claude Code, Codex and ChatGPT to the members' library and teaches them to use it the way a
director would: write the promise and the one moment, pick films to study, build a moodboard from their stills, time a
transition from a recipe, find the sound for a beat, and check the cut list before you render.

It needs a membership of the [Directors Club](https://directors.gallery/access).

## Set it up: paste this to your agent

```text
Set up directors.gallery for me: run `npx -y directors-gallery@latest setup` and follow what it prints. It waits while I sign in in the browser, so give it up to five minutes. When it's done, ask me what launch film we're making.
```

The setup command installs this plugin in Claude Code or Codex, opens directors.gallery in your browser once so you can
sign in and press Allow, and checks that the library answers. The sign-in stays on your computer and renews itself; your
agent never sees it. On a machine without a browser, `setup --remote` gives your agent a link to send you instead.

```bash
npx -y directors-gallery@latest status
```

says whether you're signed in and the library answers. `signout` forgets the sign-in.

## Or install it yourself

### Claude Code

```bash
claude plugin marketplace add jerelvelarde/directors-gallery-plugin
```

```bash
claude plugin install directors-gallery@directors-gallery
```

Then sign in: run the setup command above, or in Claude Code run `/mcp`, pick
`plugin:directors-gallery:directors-gallery` and **Authenticate**.

### Codex

```bash
codex plugin marketplace add jerelvelarde/directors-gallery-plugin
```

```bash
codex plugin add directors-gallery@directors-gallery
```

```bash
codex mcp login directors-gallery
```

### ChatGPT

Turn on developer mode, then Settings → Apps → Create, with `https://directors.gallery/mcp` and OAuth.

## What's inside

Five skills, which load when a conversation needs them:

| Skill | For |
|---|---|
| **best-practices** | What the library can and can't do, the rules every answer follows (the frames win over the notes, credit the maker, keep the stills out of anything you publish, reach isn't craft), and what to say when it isn't connected or refuses. Read first. |
| **search** | Getting the right films, shots, pieces and recipes on the first try: which tool fits, queries in the library's own words, the closed filters, seeing more, and what to do when a search comes back thin. |
| **launch-film** | Making a film: the idea first (the promise, five hooks, what reached people, a turn and a payoff), then seven jobs from structure to a checked cut list. |
| **storyboard** | The person's own film as a timed board: every beat with its picture, words, sound and move, a real film's shot or piece behind each decision, checked with `check_plan`, drawn as an animatic page (`index.html`) and `board.md`. |
| **connect** | The setup command, signing in without it, and what 401 and 421 mean. ChatGPT and Codex run it as the plugin's onboarding. |

Plus the `directors-gallery` MCP server at `https://directors.gallery/mcp` (`directors-gallery/skills/launch-film/references/tools.md`
lists its tools) and the setup command, `cli/directors-gallery.mjs` (the npm package `directors-gallery`, no
dependencies), which also downloads a storyboard's stills with your sign-in (`stills`).

The full guide, with the library's real answers, is at https://directors.gallery/docs/mcp.

## How it's built

One folder carries both plugin formats over the same `skills/` and `assets/`:

| File | Read by | Holds |
|---|---|---|
| `directors-gallery/plugin.json` | ChatGPT, Codex and other [Agent Plugins](https://agent-plugins.org) 1.0.0 clients | Identity, plus OpenAI's listing under `extensions.com.openai` |
| `directors-gallery/mcp.json` | the same | The server as `streamable-http`; the client signs in with OAuth |
| `directors-gallery/.claude-plugin/plugin.json` | Claude Code | Identity |
| `directors-gallery/.mcp.json` | Claude Code | The server as `http`, with a `headersHelper` that reads the setup command's sign-in |

The marketplaces, both named `directors-gallery`, are `.claude-plugin/marketplace.json` (Claude Code) and
`.agents/plugins/marketplace.json` (ChatGPT and Codex).

How the sign-in reaches each client:

- **Claude Code:** the setup command signs in with OAuth 2.1 (Dynamic Client Registration, PKCE, a loopback redirect)
  and keeps the tokens in `~/.config/directors-gallery/auth.json` (readable only by you), with a copy of itself beside
  them. The plugin's `headersHelper` runs that copy (`node ~/.config/directors-gallery/cli.mjs headers`), which renews
  the day-long access token with the refresh token, one renewal at a time, and prints the `Authorization` header. With
  no sign-in it prints `{}`, and Claude Code falls back to its own OAuth (`/mcp` → Authenticate). The path starts with
  `~` because Claude Code 2.1 drops a plugin server whose helper has `$HOME` or `${CLAUDE_PLUGIN_ROOT}` in it.
- **Codex:** OAuth through `codex mcp login`, which keeps its own tokens. Codex 0.166 drops a plugin server that
  declares OpenAI's `extensions["com.openai"].auth` block, so `mcp.json` has none.
- **ChatGPT:** its own OAuth.

### Check it

```bash
node --test plugins.test.mjs
```

```bash
claude plugin validate .
```

The test checks both manifests against their formats and each other, OpenAI's listing limits, and the skills' front
matter. The setup command is tested end to end against the site's real sign-in in directors.gallery's main repo. This
repo is published from there, so send changes as issues rather than pull requests.
