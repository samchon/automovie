# Direct film lighting

## Sources

<!-- @reference [Blender Studio lighting](https://studio.blender.org/tools/pipeline-overview/shot-production/lighting) starts from a key shot. [Scenario Blender lighting critique](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/dcc/blender/scenario-blender-lighting-rendering/references/critique.md) checks where the eye lands and how neighboring shots match. -->

Place lights at the [motivated sources](../../motion/cameras-and-lights.md) established for the shot. Set the key from its source. Add fill or edge light when the intended figure and background need separation.

Stage a light if a [flame or screen](../../development/entities.md#flames-screens-and-lettering) must cast direct light. Source environment maps through [asset sources](../../3d-modeling/sources.md).

Light a representative shot before matching its neighbors. Compare the sequence in cut order for where the eye lands and how faces, materials and backgrounds read. Keep changes motivated by the action or adopted look.

If the cause of a lost cue is unclear, compare clay and beauty from the same camera under [form inspection](../../3d-modeling/inspection.md#light-and-material). Adjust the lighting contrast when a competing area draws the eye. Check exposure when the entire image is too light or dark.

## Shadows

<!-- @reference `IAutoMovieLightBase.castShadow` and `IAutoMovieLightShadow` in `@automovie/interface` specify supported lights, the environment switch and shadow bounds. -->

For a missing cast shadow, check `environment.shadows.enabled`, the source's `castShadow` and the caster's position in the shadow bounds. Use a shadow-casting directional, point or spot source when the effect needs a shadow map.

## Indirect light

<!-- @reference `IAutoMovieFilmShading` and `IAutoMovieIrradianceProbe` in `@automovie/interface` define the occlusion, layer, revision and probe grid contracts. -->

Use `occlusion` in the film's `shading` when indirect light leaves gaps or contacts too bright. Match its radius to the gap scale.

For diffuse bounce from the set, put its static geometry and lights on the probes' layer. Keep actors off that layer so they receive the bounce without baking their movement into it. Place the probes in lit space, clear of solid surfaces. Change their revision when included geometry, materials or lights change. Inspect the affected surfaces for light leaks and halos.

## Visible atmosphere

<!-- @reference `IAutoMovieMedium` in `@automovie/interface` fills the scene's air. `collectMediumLights` in `@automovie/render` admits visible sources and their supported shadow maps. -->

Use the scene's `medium` when haze should reveal a light or attenuate distant shapes. In beauty, check what the medium hides, how blockers shape a shaft, and what remains visible through the camera move.
