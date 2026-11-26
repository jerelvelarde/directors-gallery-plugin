# directors.gallery

Launch films taken apart shot by shot, for your agent. This plugin connects it to the directors.gallery members'
library: every film's stills, measured structure, story map and pieces, and 63 motion recipes with their timings,
Remotion and CSS code and video-model prompts. Use it to plan, reference, time and check your own launch film.

It works in Claude Code, Codex and ChatGPT, and in other clients that load Agent Plugins.

## What you need

A member token. Sign in at https://directors.gallery/access; the members section of the home page then shows your
token. It lasts as long as your access (30 days). The **connect** skill walks you through putting it in your client:

- **Claude Code** asks for it when you enable the plugin.
- **Codex** reads it from an environment variable you set (the connect skill has the lines for `~/.codex/config.toml`).
- **ChatGPT on the web** can't take a member token yet, so you get the skills without the library's tools.

Keep the token out of chats, files and repos: it also opens the members' stills and film copies.

## What's inside

- `launch-film`: the idea first (the promise, five hooks, what reached people, a turn and a payoff), then seven jobs
  from structure to a checked cut list.
- `connect`: setting up the token and checking the connection.
- The `directors-gallery` MCP server: 17 tools to search, look, plan, build and check.

The full guide, with real answers, is at https://directors.gallery/docs/mcp.

## Good to know

The stills are references for directing your own film. They belong to the films' makers: credit the maker when you
cite one, and keep them out of anything you publish. Every answer says how sure it is (measured, read from the frames,
inferred or tagged). The library doesn't tell you what gets views.
