# Website

[DESIGN.md](DESIGN.md) owns the layouts and visual rules. Write every page, label and doc under [documentation](../.agents/skills/documentation/SKILL.md); a landing headline may be short, but each sentence makes one plain claim.

## Content

Lead with the screenplay, its staged performance and deterministic frame generation. Describe Evidence as linking selected requirements to their answers. Show motions, archetypes and scene studies as typed actions composing into a take.

State only what the repository does. Take each command, path, option, diagnostic and number from the source or a run. Show real output, or mark an excerpt as abridged and say whose numbers it shows. Omit what a release does not ship, and show people only as the polygon man.

Fix a take that fails to bake, a wrong motion or a missing archetype in its package. Link to a rule a package owns, in its JSDoc, reference page or `/api/` entry, instead of restating it.

The guide in `src/content/docs/` tells a filmmaker what to do, what happens and why. The reference in `src/content/reference/` gives commands, configuration, formats and APIs. Split a page that mixes them, linking the guide to the reference.

## Takes

Show cards and players from baked takes, never by planning a take in the browser while the visitor waits. Compute in the page only what the visitor asks for, such as another take or a playground composition.

A scene that plays must bake, so fix its record or mark it `refusedUntil` in the same change.

## Verifying

Verify on the production build, because the dev server compiles the packages for minutes and serves what the export does not. Run these scripts from `website/`:

1. `typecheck`
2. `build`, for the pre-export checks, the bake and the bundle check
3. `smoke`, which opens every case in a headless browser
4. `shots --full --scroll` at 1440 and 390 px
   - Check both themes and reduced motion.
5. `posters`, to inspect the take stills

Judge the screenshots under [visual debugging](../.agents/skills/visual-debugging/SKILL.md) and DESIGN.md.
