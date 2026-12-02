# Evidence configuration

Make `evidence.config.ts` select the work the commission has. The installed evidence package's types and JSDoc own its options, their spelling, its selectors and its annotations.

## Engineering

Keep the default engineering claims: every source declaration and test answers the shared engineering checklists of the [development contracts](../contracts/development/SKILL.md). Scenes, films and catalog cases document their realization under the composition, films and catalog contracts instead of common.

Enable `development.entities` and `development.behaviors` when their first declarations exist, unless the route opens them later.

Enable `development.composition` when the first [screenplay scene or film declaration](answering.md#film-composition) and its screenplay source exist.

Use `development.catalog` for a [separate review catalog](../motion/catalog-cases.md). Provide its case sources, review film and acceptance record.

## Story

Use the adopted [route](../story/workflow/routes.md#choosing-the-route) when it runs narrative passes. For [a screenplay without passes](../story/workflow/routes.md#who-writes-the-screenplay), use `narrative: { mode: "none" }` when configuring its film. Set `screenplay: "fixed"` in that object for supplied text that must stay verbatim. The film claim checks its scene files without requiring section or beat headings. With development composition enabled, code realizes the instructions as well as the screenplay. Omit `narrative` for a standalone asset.

Set the finished draft's layer in `narrative.construction` to `"evidence"` for its Evidence pass. Set it to `"disabled"` once that pass is accepted. Later layers still use the closed manuscript as source material. A downstream pass can check discovery that governs its own scope. Close an explicitly enabled `index` stage with the outline.

### Research

On the short route with narrative passes, a study under `docs/research/` enables research by default. On other routes, set top-level `research: "evidence"` when a study is ready to check. The research selection is independent of the narrative stages.

After checking the studies, record their checked revision under [route completion](../story/workflow/routes.md#completion). Set top-level `research: "disabled"` when no new study needs checking. Cite the checked revision during later work.

Complete work is the default scope. A pilot follows [scope expansion](../story/correction/repair.md#scope-expansion).

## Changing the graph

Inspect every affected population and relationship together, including those outside a pilot and the engineering claims. Closed narrative work keeps its boundary under [closed passes](../story/correction/repair.md#closed-passes).
