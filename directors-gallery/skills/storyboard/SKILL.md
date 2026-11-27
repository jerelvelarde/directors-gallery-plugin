---
name: storyboard
description: >-
  Storyboard the person's own launch film, product video, teaser or announcement from the directors.gallery library:
  every beat timed, with what's on screen, the words, the sound, the move into it, and a real film's shot or piece
  behind each decision, checked with check_plan and drawn as an animatic board (Picture and Sound lanes) they can open
  in a browser. Use it whenever someone wants a storyboard, a shot list, a beat sheet, an animatic, a cut list or "the
  structure of my video", or wants to turn a brief, a script or an idea into a plan they can build, even if they never
  say storyboard.
---

# Storyboard a launch film

Work as a director whose every decision has a film behind it. The person brings the product and the idea; the library
brings what real launch films did at the same moment; the board puts them on one time axis.

**Read best-practices first** if it hasn't been read in this conversation, and follow **search** for every search.

## What counts as evidence

Every decision on the board rests on one of three things, and says which:

1. **The person's words**: their brief, their product, their constraints, quoted or kept in their terms.
2. **A shot or piece you looked at**: its id, film, maker and time, with its still seen, not just its note.
3. **A measured fact**: `get_structure`'s medians across the library, a film's measured cut rate or energy arc,
   `check_plan`'s numbers. Say it's measured.

Each beat's `evidence` is **precedent** when two or more films show its decision, **example** when one does, and
**my call** when none does. A my-call beat is allowed; an unlabelled one isn't. No "launch films usually…" unless it's
a measured median, and no claim that a beat will get views.

## Workflow

### 1. Scope

From the brief, write four lines before any search:

- **The promise**: what the viewer gets, in 14 words or fewer.
- **The moment**: the one moment that makes someone go "oh". The camera will be on it.
- **The spec**: target length, format (16:9, 9:16, 1:1), frame rate (24, 30 or 60) and voice (voice-over, captions,
  people on camera, none).
- **What must survive**: the person's product name, claims, copy and anything they said is fixed.

If something the board can't be built without is missing (the product, or what it does for whom), ask it, all in one
round of at most three questions. Assume the rest, and put each assumption in the spec line where they'll see it.

### 2. Structure

Call `get_structure` with no film for the medians across the library: when the story turns to the product, when it's
on screen, how long the demo runs. Then lay out the beats in milliseconds from the first frame, in story roles: hook,
problem, intro, demo, proof, turn, payoff, ask or end card. Not every film has every role; the person's idea decides.
Depart from a median only for a reason as strong as a film that does, and say so on the beat.

Hold these as you lay out times:

- The hook reads by about 3 s, with the sound off.
- By about 10 s a viewer can say what the product does for them.
- The moment has its own beat, long enough to land.
- The end holds at least 2 s on something readable.

### 3. References

For each beat, find one or two shots or pieces that show its decision, following **search**: `search_shots` with its
`role`, `search_pieces` with `type: "beat"` and its `kind` for the story moment, `type: "move"` or `"transition"` for
how it moves, `type: "image"` for what's on screen. Prefer references from different films, so a beat is precedent,
not one film copied. Look at each still before you cite it. Take one device from each film, never a whole film.

Keep for each reference: its id, film, maker, time, what it shows in a few words, and the link printed beside its still.

### 4. Moves and sound

- **Cuts carry most films.** Give a beat a designed move only where the idea needs one, and never two moves in the
  same second.
- **A transition from a recipe:** `get_recipe` with only the formats needed. Its `key_ms` goes on the cut: the clip
  starts at cut − `key_ms`. Put the hit on the first frame of the new shot.
- **The sound under each beat:** `search_pieces` with `type: "sound"` (and `job`, `family`) for what real films put
  there. Silence counts as a sound, with its length.

### 5. Check

Run `check_plan` with the board's beats (`label`, `start_ms`, `end_ms`, and `text`, `text_px`, `recipe`,
`recipe_start_ms`, `key_on_ms` where they apply), its `cuts_ms`, `fps` and the frame `height`. Fix every line it
reports, run it again, and keep its last answer for the board.

### 6. Draw the board

1. Copy `assets/board.html` to `storyboard/<slug>/index.html` in the person's project (`<slug>` from the working
   title), and replace the JSON inside `<script type="application/json" id="board">` with this film's board. Keep the
   shape of the example: `title`, `promise`, `moment`, `spec`, `beats` (each with `n`, `start_ms`, `end_ms`, `role`,
   `picture`, `text`, `sound`, `move`, `refs`, `evidence`, `note`), `sound` (cues by time), and `check` (check_plan's
   last answer, as text).
2. **The stills.** If this computer has the directors.gallery setup command's sign-in, download the references'
   stills beside the board:
   `npx -y directors-gallery@latest stills storyboard/<slug>/stills <link> <link> …` with the links you kept. It
   fetches only directors.gallery's own links and git-ignores the folder. Point each reference's `still` at its file
   (`stills/<film>-<file>`, as the command prints). Without that sign-in (Codex, ChatGPT), leave `still` out and keep
   `link`: the board links to the still instead.
3. Write `storyboard/<slug>/board.md` beside it: the four scope lines, then a table of the beats (time, role, on
   screen, words, sound, move, references with credits, evidence), then check_plan's answer. It's the board for
   agents and for git.

Open `index.html` in the browser where you can, and show the person the beats' stills in the conversation too.

### 7. Report

Lead with where the board is, then five lines at most: the promise, the moment and its time, the length against the
target, check_plan's verdict, and what's left for the person to decide (a my-call beat, an assumption). Offer the next
step: build a beat in Remotion or CSS from its recipe, write the video-model prompt for a beat, or design the sound.

## Changing the board

A change the person asks for goes back through the step it belongs to (a new beat gets references and evidence, a
retime gets checked again), then the board and board.md are rewritten. When they ask why a beat is built a way, answer
from its evidence: name the films, or say it was your call.
