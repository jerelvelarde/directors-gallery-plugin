# The directors.gallery tools

The members' MCP server has 22 tools: the 17 below read the library. The other five (`list_boards`, `get_board`,
`create_board`, `add_pieces`, `update_board`) keep a Directors Club member's own boards, and work only with the member's
own token from https://directors.gallery/club/agent; through the plugin's sign-in they refuse and say so, and the
**storyboard** skill's board is the one to make instead. The server's own description gives the library's current
counts and version.

## Find

| Tool | What it gives | Ask it like |
|---|---|---|
| `search` | Transitions, animations, films, shots, takeaways and sounds by words, with a still for each result. Narrow with `types`. | "Transitions for a product reveal" |
| `search_pieces` | The parts of films: shots, moves, transitions, images and their type, story beats and sounds, by words and closed tags (`type`, `kind`, `device`, `technique`, `job`, `film`). | "Type that builds word by word" |
| `search_shots` | Shots by words, film, recipe or story role (`role`: hook, problem, intro, reveal, demo, proof, payoff, team, cta, end). | "Every call-to-action shot" |
| `find_similar` | Films like a film, or shots like a shot, with the reasons. | "Films like Lemma" |
| `list_films` | The films, filtered by industry, format and style or by the measured ground, pace and energy, and sorted by views, length, product timing or cut rate. | "Films that show the product first" |
| `list_recipes` | The 63 recipes, by kind, family or review status. | "Only the expert-reviewed recipes" |

## Look

| Tool | What it gives | Ask it like |
|---|---|---|
| `get_storyboard` | A film shot by shot: each shot's notes, then its still, 480 or 960 px. Pass `shots=[…]` for some of them. | "Storyboard Astra's first five shots" |
| `get_film` | One film whole: credit, spec, sections, palette, type, takeaways, sounds and shot list. | "Everything on Lemma" |
| `get_shot` | One shot: what's on screen, how it moves and leaves, the sounds at the cut, its still. | "Shot 2 of Keep thinking" |
| `get_piece` | One piece in full: each tag with its meaning and how sure it is, what goes with it, and the span of the film to play. | "Open openai-astra-mv01" |
| `get_reference_images` | Stills for a recipe or a search, to use as visual references. | "Show me scroll pushes" |

## Plan and build

| Tool | What it gives | Ask it like |
|---|---|---|
| `get_structure` | Story roles over time, cut rate, product timing, the energy arc, the four checks and the story map. One film, or every film side by side with medians. | "When do launch films show the product?" |
| `get_recipe` | A move's timings in ms and in frames at 24, 30 and 60 fps, its easing and sound, HTML and CSS, a Remotion component, a prompt, and every shot it was seen in. | "The scroll push in Remotion" |
| `get_palette` | A film's measured colours with their share of the film, then its named swatches. | "Keep thinking's palette" |
| `get_type` | Typography notes for one film or all. | "How does Lemma set its subtitles?" |
| `get_takeaways` | The "steal this" notes, each with its time. | "What should I take from Lemma?" |

## Check

| Tool | What it gives | Ask it like |
|---|---|---|
| `check_plan` | A draft's reading time, legibility, first frame, recipe timing and cut rate, then the four checks. | "Check my cut list" |

`check_plan` takes `fps`, the frame `height` its text sizes refer to, `beats` (each with `label`, `start_ms`,
`end_ms`, and optionally `text`, `text_px`, `recipe`, `recipe_start_ms`, `key_on_ms`) and `cuts_ms`. For example:

```json
{
  "fps": 30,
  "beats": [
    { "label": "Hook card", "start_ms": 0, "end_ms": 900, "text": "Every meeting, written up before you stand", "text_px": 36 },
    { "label": "Problem", "start_ms": 900, "end_ms": 14000 },
    { "label": "Product on the hit", "start_ms": 14000, "end_ms": 20000, "recipe": "cut-on-the-hit", "recipe_start_ms": 13300, "key_on_ms": 14000 },
    { "label": "Demo", "start_ms": 20000, "end_ms": 52000 },
    { "label": "End card", "start_ms": 52000, "end_ms": 53000, "text": "Try it free" }
  ],
  "cuts_ms": [900, 3000, 5200, 7100, 9000, 14000, 20000, 20060, 26000, 33000, 40000, 46000, 52000]
}
```

For that plan it says to hold the hook card 2.6 s (seven words at 0.3 s each, plus 0.5 s) and set it at 44 px, start
the recipe at 13,220 ms so its key frame lands on the cut, drop the two-frame shot at 20 s, and hold the end card at
least 2 s.

## Playing a moment

There's one still per shot, plus each piece's own. For a moment in between, `get_piece` gives the span to play from
the film's hosted copy; that link takes the member's token as an `Authorization: Bearer` header, like the server.
