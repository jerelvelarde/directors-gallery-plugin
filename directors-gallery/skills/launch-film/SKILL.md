---
name: launch-film
description: >-
  Plan, reference, time and check a launch film or product video with the directors.gallery library: launch films
  taken apart shot by shot, with their stills, measured structure, story maps and pieces (moves, transitions, images,
  story beats, sounds), and 63 motion recipes with timings, Remotion and CSS code and video-model prompts. Use it
  whenever someone is making a launch film, product demo, reveal, teaser, trailer or announcement video, and wants to
  know how long the hook should run or when the product should appear, which films to study, a moodboard, a transition
  or animation with exact timings, code for a move, a prompt for a video model, the sound for a beat, or a check of a
  cut list before rendering. Also use it for "how did <film> do <move>", "films like <film>" or "make it like that
  launch film", even when they never name directors.gallery.
---

# Launch film

directors.gallery is a library of launch films taken apart shot by shot: picture, motion, sound and story. Its tools
come from the plugin's `directors-gallery` MCP server. The person you're working with directs: they own the idea and
approve each step. You look things up, show them the frames, time the moves and check the work.

If the `directors-gallery` tools aren't available, or they answer 401 or 421, run the **connect** skill first.

## Rules that hold everywhere

- **Frames win over notes.** Most notes are a first pass marked `ai-draft`, and some are wrong. Look at the still
  (`get_shot`, `get_storyboard`, `get_reference_images`) before you lean on a note. Ask for
  `review=expert-reviewed` where only checked material will do.
- **Say how sure each claim is.** Every answer marks its facts as measured, read from the frames, inferred or tagged.
  Keep that label when you pass a fact on.
- **Credit the maker** of every film you cite: name the film, the maker and the time, such as "the scroll push in
  Anthropic's Keep thinking, 0:12". Each answer carries the credit.
- **The stills are references, not material.** Look at them freely while planning and show them to the person. They
  belong to the films' makers: never put them, or the films' footage, logos or copy, in anything that ships or gets
  published. The recipes are re-creations of techniques, so their code is yours to adapt.
- **Reach isn't craft.** Views sit with each film as reach; audience size and subject drive them. Never present a
  feature as the reason a film took off. Use reach to decide where to look, not what to copy.
- **Times are film time.** `check_plan` takes milliseconds from the first frame. Recipes and pieces give frames at
  24, 30 and 60 fps; read frame counts from their tables rather than converting by hand.
- **Cite by id.** Every answer names films, shots and pieces by id (`openai-astra-mv01`, `lemma-sb02`). Use the ids,
  so the next call can pick up where the last one left off.
- **Show, don't list.** When a step produces stills, a palette or a board, show the person the images rather than
  describing them.

## Make it land (before any shot is chosen)

The idea decides whether anyone stops for the film; the jobs below only make it well.

1. **The promise and the one moment.** Call `get_structure` with a `film` for its story map: the concept and the image
   it leaves behind. Each film fits in one sentence that starts with its device (a reversal, a lineage, a character).
   Write the person's the same way: what the viewer gets, in 14 words or fewer, and the one moment that makes someone
   go "oh". If it doesn't fit in one line yet, no edit will fix it.
2. **Five hooks, keep one.** `search_pieces type=beat kind=hook` shows how films open, and adding `device=` counts each
   kind. The commonest openings (the product's name first, a bold claim, a founder saying hello) are the ones a
   stranger has scrolled past most. Draft five hooks, each a different device, each written as its first three
   seconds. Judge them the same way: with the sound off, would a stranger stop?
3. **Learn from what reached people.** `list_films sort=views`, then `get_takeaways` on films closer to the person's
   own: teams their size, a similar product. Take one device from each film, never a whole film.
4. **A turn and a payoff.** `search_pieces type=beat kind=turn` and `get_structure` show where films change their mind
   and what the product leaves behind. A demo shows what the product does; plan the turn and the payoff before the
   demo.

## The seven jobs, in the order a film gets made

| # | Job | Tools | What to do with the answer |
|---|---|---|---|
| 01 | Plan the structure | `get_structure` (no film for medians across the library, then one film) | Across the library the story turns to the product by about 0:08 and it's on screen by about 0:10; the demo takes about a third. Plan the turn there unless there's a reason as strong as the film that breaks it. |
| 02 | Find reference films | `list_films` (filters such as `ground=dark pace=fast`, or `sort`), `find_similar` | Pick two or three films to study, not twenty. Drop a film that only matched on industry: every row says why it matched. |
| 03 | Build a moodboard | `get_storyboard film=… shots=[…]`, `get_palette`, `search` with a look in words | Stills come back as images, each with a link that takes the same token. The measured palette is the film overall; the named swatches are accents picked by eye. |
| 04 | Time a transition | `search types=[transition]`, `get_recipe id=… formats=[remotion\|css\|prompt]` | Put the recipe's `key_ms` on the cut: clip start = cut − `key_ms`. Put a hit on the first frame of the new shot, not a frame early. Check the "seen in" stills before committing. |
| 05 | Prompt a video model | `search_pieces type=move`, `get_piece id=…` | Element, technique, phase, ease and timing in frames are the words the prompt needs. "Recipe: none fits" means write the move from the piece. |
| 06 | Design the sound | `search_pieces type=sound` (with `film=`, `job=`), `get_piece` | Silence counts as a sound, with its length measured. Each sound links to the beat it sits under. |
| 07 | Check the draft | `check_plan` | Fix each line it reports, then run it again. |

For what each of the 17 tools gives and how to ask for it, read `references/tools.md`.

## Adapting a recipe

- Ask `get_recipe` for only the formats needed: `remotion` (a frame-driven component), `css` (scoped HTML and CSS
  with a reduced-motion guard), `prompt` (the move in ms, frame counts and the easing curve, for a video model or
  another agent) or `spec` (the raw tracks).
- Replace the demo stage with the real shots and UI. Keep the move window, the easing and the stagger. Leave out
  demo-only layers.
- Trim a micro-animation's lead-in, or the film opens on blank frames.
- Each recipe says whether its timing is measured, partly measured or estimated. Treat an estimate as a starting point
  and check it against the stills.
- Use one designed move per beat and don't stack two in the same second. Straight cuts carry most films; the craft is
  where the cut lands (on a word, on a hit, into silence).

## The quality bar before anyone else sees the cut

- The hook reads by about 3 s with the sound off.
- By 10 s a viewer can say what the product does for them.
- There's one unmistakable moment, and the camera is on it.
- Every word reads on a phone, in a frame 360 px wide.
- The end holds at least 2 s on something readable.

`check_plan` measures the reading times, sizes, holds, recipe timing and cut rate, then scores the plan on the four
checks every film in the library is scored on (opening, readability, end hold, length). For the rest, have a reviewer
that didn't make the cut watch it on mute, and fix what it finds first.
