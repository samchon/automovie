# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.bind

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`bindRenderStyle` selects by the declared style. `readCartoonBands` compares stop order, colour components and cosine ranges on the scene or material that owns the declaration. Neither path inspects a model name, shape or action.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`bindRenderStyle` stores a declaration and performs no optical calculation. `readCartoonBands` checks the stops once in order, comparing dimensionless cosines after binary32 rounding and checking optional colour labels through `AutoMovieGeometryMath.linearColorToSrgbHex`. The style permits one to eight stops, each costing one fragment vector and one filtered transition. An invalid count or a collapsed interval reports a fault and inherits the underlying shading without truncation. This limit is independent of image size and depth. Beauty later uses the same light and shadow samples for all stops, with work linear in lights plus stops per fragment. `createCartoonPatch` cites the half-vector method for highlights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The scene owns its current declaration and admission faults. A new bind clears obsolete band faults and a physical or null binding removes the cartoon selection. Binding allocates no GPU resources. `prepareCartoonLook` ties each later shader copy to the source material and removes the disposal listener when releasing that copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`drawCartoonScene.test.ts` calls `AutoMovieRenderStyle.bind` on physical and cartoon scenes with glass, omitted geometry, cutouts and deformation. “keeps material overrides local across sharing, cloning and removal” compares same-named materials. “reports invalid and collapsed stops beside inherited shading and clears faults on rebind” covers reversed and coincident thresholds, an invalid exponent and a failed draw. `checkCartoonBands` compares three positions on an orthographic plane against linear RGBA8 values, including hard and softened equality, a moving blocker, opposing rays, fill alone and a grazing rim. One RGB code accounts for rounding at eight bits and alpha must match exactly.

- satisfied: true

# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The scene's style and override material select the drawing operation. The outline reads surface identifiers, depth, material slots, projection and viewport. No mesh name or use participates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The standalone view shares the beauty pass's image-space edge detection and coherent line filtering. `CARTOON_LINE_SHADERS` cites Nienhaus and Döllner and Kang, Lee and Chui. `planCartoonTile` composes the edge stencil, the longest walk or gap search and one separable Gaussian radius per axis, taking the larger of that support and the rim disc. Widths are actual raster samples after supersampling. Only the depth and intermediate mark rasters grow by this border, bounded by the full gate. A texture limit reduces the available border and reports a camera warning.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The host retains its renderer policy. The scene keeps its binding and materials. `drawCartoonLines` restores the original projection, inverse, target, layers and renderer state even on a draw failure. Materials release their shader copies. The renderer owns the palette and filtering stage until an unstyled draw, a draw failure or `AutoMovieRenderSceneResource.releaseRenderer`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

`drawCartoonScene.test.ts` exercises the public standalone draw over physical and standard meshes, glass and hidden detail with and without an override. It compares the host policy during each draw and verifies release on removal. The crop test preserves a shifted lens in perspective and parallel projection even on failure. `checkCartoonInkCoverage` compares every RGBA channel of cropped curved contours with the corresponding full-gate pixels at 256 and 512 pixels, with uniform and per-material widths.

- satisfied: true

# src/scene/material/AutoMovieRenderStyle.ts#AutoMovieRenderStyle.describe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/material/AutoMovieRenderStyle.ts` and the 1 internal modules reachable from `MESH_CARTOON_FORMS` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Reads, admits, formats, orders or binds declared values (`internal/cartoon-drawing/MESH_CARTOON_FORMS.ts`). It applies no optical, rendering or geometric method and no fitted constant, so there is none to name and no limit of its own ends its work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Ownership as its doc states it: "The maker of a mesh says it once."

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

Only one test block calls it through the public name: "counts a morph region as its part, and tells bodies, masses and flat ones apart" (`internal/cartoon-drawing/collectCartoonUnits.test.ts:28`). Repair: add a case on an unrelated scene, shape, size or format through the public export.

- satisfied: false
