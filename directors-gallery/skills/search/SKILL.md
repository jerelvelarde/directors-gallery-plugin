---
name: search
description: >-
  Gets the right films, shots, pieces and recipes out of the directors.gallery library on the first try. Use it before
  every call to search, search_pieces, search_shots, find_similar, list_films or get_reference_images: which tool fits
  the target, writing a query the library's word-matching search ranks well, using the closed filters instead of words,
  seeing more results, and what to do when a search comes back thin or a still won't open.
---

# Searching the library

**Read best-practices first** if it hasn't been read in this conversation. A calling skill (storyboard, launch-film)
may set its own rules, such as how many references per beat; where they differ from these, the calling skill wins.

## How the search works

It matches **words, not meaning**. Each word of the query is looked for in a result's fields (its name and tags
count most, then its description), with prefixes ("scroll" finds "scrolling") and a short list of synonyms ("whoosh"
also finds swish and whip, "logo" finds wordmark, "hook" finds opening and cold open, "end card", "call to action"
and "the first 3 seconds" are understood). A result scores by how many of the query's words it has, and the whole
phrase appearing in one field counts extra. So:

- **Use the library's own words.** The breakdowns say "scroll push", "whip", "type-on", "count up", "end card",
  "product intro", "logo on black", "UI zoom". A recipe's id is the surest query (`scroll-push`).
- **Two to four words. No filler.** Every extra word that matches nothing lowers the right result, and common words
  ("the", "for", "with", "my", "nice") match noise. "a really nice scroll push transition for my product launch" ranks
  a stray type card above the scroll push recipe; "scroll push" puts it first.
- **Don't describe, name.** "the moment the product appears for the first time" finds type cards with "first" in them;
  "product intro", or the `intro` filter below, finds the moment.
- **Leave out the person's product, copy and brand.** They aren't in the library.

## Choosing the tool

| Target | Tool |
|---|---|
| A transition or micro-animation to build (its timings and code) | `search` with `types: ["transition", "animation"]`, then `get_recipe` |
| A film, or films with a trait ("dark ground, fast cutting", an industry, a format) | `list_films` with its filters and `sort`; `search` with `types: ["film"]` for words |
| Films like a film, shots like a shot | `find_similar` (`same: ["ground"]` keeps the same look) |
| Shots in a story role (hook, problem, intro, reveal, demo, proof, payoff, team, cta, end) | `search_shots` with `role`, words optional |
| A part of a film: one element's move, a transition that takes time, an image and its type, a story beat, a sound | `search_pieces` with `type` and the closed filters |
| Stills for a recipe, to look at or put in a prompt | `get_reference_images` with `recipe` |
| One film shot by shot | `get_storyboard` (not a search) |

## Filters before words

`search_pieces` has closed filters, and a filter is exact where words are loose. Use one whenever the target has a
value in its list:

- `type`: shot, move, transition, image, beat, sound.
- `kind`: for beats the story moment (hook, problem, intro, proof, turn, payoff, ask); for images what the still is of
  (logo, type-card, data, ui-screen, ui-element, product, person, place, object, graphic); for sounds the cue (music,
  amb, fx, edit).
- `device` for how a beat works, `element`, `technique`, `phase` and `ease` for moves, `family`, `material` and `job`
  for sounds, `treatment` and `face` for an image's set type, and `visual` for a still's tags (`{"framing": "cu",
  "hue": "blue"}`).

`type: "beat", kind: "hook"` returns every tagged hook (88 today); the word "hook" returns twice as many, half of them
other beats that mention a hook. Add a word only to rank inside a filter ("typewriter" among `type: "move"`). If you
send a value that isn't in a list, the tool answers with the list: pick from it, don't guess again.

`list_films` and `search` also filter films by `industry`, `format`, `style` and `ai`, and `list_films` by the measured
ground, pace and energy. `film` keeps any search to one film.

## Seeing more

There are no pages. A search returns its top `limit` (up to 50, 60 for `search_shots`) and attaches stills for the
first 12. To look wider: send the same query with a higher `limit` and `images: false`, read the list, then look at
the ones that fit with `get_shot`, `get_piece` or `get_storyboard film=… shots=[…]`. Resending the same query with the
same `limit` returns the same results.

## When a search comes back thin

1. **Swap a word for the library's word** (a recipe name, a role, a closed value), or drop the weakest word.
2. **Move a word into a filter**, or out of one if the filter is too tight.
3. **Pieces aren't in for every film yet.** Moves, timed transitions, images and beats cover some films; shots and
   sounds cover all of them. The empty answer says which films have pieces. For a film without them, use
   `search_shots` or `get_storyboard`.
4. **A named film doesn't come up:** try its brand, its maker or its handle (the `film` argument takes any of them),
   then `list_films`. If it isn't there, say so in one line and carry on without it. Never describe it from memory.

## Looking at what came back

- **Look at the still before you cite a result.** A title says what the note says; the frame says what's there.
- **Stills come small (480 px).** For detail, or when a still won't open (they're WebP, and some hosts can't show
  WebP), ask for `size: "large"` in `get_storyboard` (960 px JPEG), or open the piece with `get_piece`.
- **Keep the id, film, maker and time of everything you might cite**, so a later step can credit it without searching
  again.
