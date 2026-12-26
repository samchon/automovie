# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.planGlare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 1 internal modules reachable from `planFilmGlareImplementation` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The separable normal convolution in [Filter Effects Module Level 1](https://www.w3.org/TR/filter-effects-1/#feGaussianBlurElement) supplies the weights. Geometry halves the footprint until the narrower deviation is under four level pixels, splitting a long streak across further passes. The three-deviation radius therefore needs at most twelve positive offsets per pass. The planner normalizes the centre plus both wings, walking the levels and emitted passes for each kernel without a raster scan. Invalid heights raise an error.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The glare-energy case in `scene/lighting/AutoMovieRenderFilmResponseStage.test.ts` checks two kernel weights, levels at 100 and 800 rows, the tap bound and the sum of both wings plus centre. Zero, negative, fractional and unsafe pixel counts fail before planning.

- satisfied: true

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.prototype.accumulate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller places the scene and chooses the sample index, count and optics. `withPanelSample` reads the emitting rectangle. The sum sees associated light and alpha from the placed geometry, independently of which rig produced it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A shutter sample has one equal share of the exposure, the box filter of [Physically Based Rendering, section 8.8.3](https://pbr-book.org/4ed/Sampling_and_Reconstruction/Image_Reconstruction) applied over time. For N ordered samples the caller makes N geometry submissions and any medium passes, N full-frame additions and one final division. Two alternating float targets hold the sum, independent of N. A failed draw propagates and the next sequence starts at index zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Index zero starts a fresh sum in the stage's alternating targets. `withFilmSample` scopes the shader index to the synchronous draw and restores the previous uniform. `addFilmSample` restores hidden overlays and returns the renderer to its prior destination, curve, exposure and clearing policy, reporting independent failures together.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

“Starts a fresh shutter sum” in `scene/lighting/AutoMovieRenderFilmResponseStage.test.ts` alternates four samples under a point light with two under a directional light, changing raster shape and returning to the original request. It checks the first flags, geometry draw count, final reciprocal and single display submission. The failed-sample case checks both causes and the return to the host exposure.

- satisfied: true

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.prototype.dispose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Disposal follows the stage's ownership groups. The number of glare levels, sample targets and medium programs comes from the resources allocated during drawing. None requires a query about the depicted subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Releases or restores what its owner holds. It computes nothing, so there is no method, constant or limit to state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The stage releases its linear colour and depth, glare pyramid and kernels, grade textures, sample sum, medium, programs and quad. The target groups drop their references before dispatching disposal events. One failed listener cannot stop the other groups, and nested failures retain their original order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The fresh-sum and failed-sample cases in `scene/lighting/AutoMovieRenderFilmResponseStage.test.ts` dispose stages after repeated raster changes and an interrupted draw. The stage-level test `internal/film-compositing/disposeFilmResponseStage.test.ts` checks all thirteen observed retirement events and the order of six independent listener failures.

- satisfied: true

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.prototype.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The draw follows the requested response, shutter status, scene media and the materials' tone-mapping flags. Overlay classification and the optional glare sequence use those properties for every scene.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`drawFilmResponseStage` walks the placed scene for overlays, holding its transforms for the pass sequence as described in `withFrozenSceneMatrices`. A plain clear-air scene draws directly. With optics it uses the linear draw or the completed shutter average, the declared medium and glare, one raster response and any overlays. Glare work scales with the pixels at each planned level and the taps of its kernels. The stage propagates draw failures without dropping expensive layers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

The stage keeps its own targets and uniforms. The draw restores the borrowed masks and background, then tries each renderer setting independently, including the shadow-update switch. A failed destination bind is reported with any earlier submission error. The host chooses when to dispose the stage.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

“Carries alpha” in `scene/lighting/AutoMovieRenderFilmResponseStage.test.ts` returns to an opaque draw after transparent and coverage draws and checks the response flag and target order. The shutter test checks one display draw from a finished sum. In `scene/assembly/filmToneCurves.test.ts` the response shader receives each of four curves with unit exposure.

- satisfied: true

# src/scene/lighting/AutoMovieRenderFilmResponseStage.ts#AutoMovieRenderFilmResponseStage.resolveBeautyComposition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Searched the code of `src/scene/lighting/AutoMovieRenderFilmResponseStage.ts` and the 2 internal modules reachable from `resolveFilmBeautyCompositionImplementation` for subject words. The search finds no subject word. No branch or table found there chooses by action, body, body part or kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The composition is an ordered list of sources, before any optical mixing. A linear scan sums the dimensionless weights of full-frame sources. Only a lone picture can add a fill, so N inputs give at most N + 1 outputs. The sum allows one binary64 spacing at one per term for rounding. Empty lists, out-of-range weights and incompatible totals produce errors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#state-resources-and-findings

Its call path (import closure) reaches no module-level `WeakMap` or `WeakSet` store, and a search of `packages/render/src` finds no `Math.random`, `Date.now` or `node:`/React import. Its doc hands it no resource to own beyond what it returns or restores.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-scenes

The picture-weight case of `scene/lighting/AutoMovieRenderFilmResponseStage.test.ts` checks an opaque or transparent fill for a quarter-weight picture and an explicit two-source dissolve with an inset. The inset keeps its position and identity without changing the required full-frame total. A pair of quarter-weight pictures is refused.

- satisfied: true
