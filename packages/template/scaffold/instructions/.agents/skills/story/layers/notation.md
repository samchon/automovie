# Notation

Scripts and authored screenplays share [heading identities](#identities). Keep the supplied format of a fixed screenplay.

## Blocks

For an authored screenplay, use [BBC](https://downloads.bbc.co.uk/writersroom/scripts/screenplay.pdf) or [Final Draft](https://www.finaldraft.com/learn/screenplay-formatting-elements/) blocks unless the commission sets another form. Use a heading like `INT. LOCATION - DAY`, short present-tense paragraphs of visible or audible action, and an uppercase speaker cue on its own line.

Start a new action paragraph at each change of action, response or attention. Mark off-screen speech, voiceover, overlap, screen text and time shifts wherever they would otherwise be ambiguous.

Write events in the order the viewer discovers them. When attention shifts during an ongoing action, show what continues underneath. Estimate running time from the performed action, overlapping speech, pauses and edit. Name the clock for a fixed cue when screen time, story time or a replay differ.

Where music is stated, name its usage. Visual music comes from a source the picture shows.

- `BI` background instrumental and `BV` background vocal.
- `VI` visual instrumental and `VV` visual vocal.
- `MT` main title and `ET` end title music.

## Identities

A script episode has an H1 for the episode and H2s for scenes. An authored screenplay scene has an H1 for the scene, H2s for sections and H3s for beats. Give each lower heading an explicit anchor for code, Evidence and review.

Never reuse or renumber an anchor in any layer, or a scene file's number. Number scene files with room for insertions, such as `010-` and `020-`, and record removals and insertions this way:

- Retain the heading of a removed script scene, screenplay section or beat.
  - Under it, keep only the line `OMITTED`.
- Keep only H1 and `OMITTED` in a removed screenplay scene file.
  - This retires its section and beat anchors.
- Give an inserted script scene, screenplay section or beat a new anchor.
  - Use a suffix such as `{#s03-b04a}`.
- Give an inserted screenplay scene file an unused number between neighbors.

## Opening state

<!-- @reference [ScreenSkills](https://www.screenskills.com/job-profiles/browse/film-and-tv-drama/technical/script-supervisor-film-and-tv-drama/) describes how script supervisors track action, eyelines and props across takes. -->

Establish the opening relationships and state that the action depends on. If a starting fact would spoil a reveal, put it in a separate HTML comment before the scene heading inside the first section.
