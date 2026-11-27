# directors.gallery

Launch films taken apart shot by shot, for your agent. This plugin connects it to the directors.gallery members'
library: every film's stills, measured structure, story map and pieces, and 63 motion recipes with their timings,
Remotion and CSS code and video-model prompts. Use it to plan, reference, time and check your own launch film.

It works in Claude Code, Codex and ChatGPT, and in other clients that load Agent Plugins.

## What you need

A membership of the Directors Club (https://directors.gallery/access). Then paste this to your agent:

```text
Set up directors.gallery for me: run `npx -y directors-gallery@latest setup` and follow what it prints. It waits while I sign in in the browser, so give it up to five minutes. When it's done, ask me what launch film we're making.
```

Your browser opens directors.gallery once: sign in and press Allow. The sign-in stays on your computer and renews
itself, and your agent never sees it. The **connect** skill covers the rest: a machine without a browser, signing in
without the setup command, and what 401 and 421 mean.

## What's inside

- `best-practices`: what the library can and can't do, the rules every answer follows, and what to say when it isn't
  working. Read first.
- `search`: the right tool and query for every search.
- `launch-film`: the idea first (the promise, five hooks, what reached people, a turn and a payoff), then seven jobs
  from structure to a checked cut list.
- `storyboard`: your film as a timed board with a real film's shot or piece behind every beat, checked and drawn as an
  animatic page you open in a browser.
- `connect`: the setup command, signing in, and checking the connection.
- The `directors-gallery` MCP server: 22 tools. 17 read the library, to search, look, plan, build and check. The other
  5 keep a Directors Club member's own boards, and need the member's own token from https://directors.gallery/club/agent:
  through this plugin's sign-in they say so and do nothing.

The full guide, with real answers, is at https://directors.gallery/docs/mcp.

## Good to know

The stills are references for directing your own film. They belong to the films' makers: credit the maker when you
cite one, and keep them out of anything you publish. Every answer says how sure it is (measured, read from the frames,
inferred or tagged). The library doesn't tell you what gets views.
