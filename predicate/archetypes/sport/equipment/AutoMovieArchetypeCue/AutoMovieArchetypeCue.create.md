# packages/archetypes/src/sport/equipment/AutoMovieArchetypeCue.ts#AutoMovieArchetypeCue.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeCue.ts#AutoMovieArchetypeCue.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeCue.ts#AutoMovieArchetypeCue.create #dc8228a Opened the function, createCueArchetype, declareCue, CUE_BANDS and the archetype compile path. -->

The pool cue is an archetype family: a butt and a tapered shaft lying on the floor, `butt`, `shaft` and `tip` sites and a mass. `create` returns `AutoMovieArchetype.IConstruction`; no stroke is declared.

It calls `packages/archetypes/src/internal/sport-implements/createCueArchetype.ts#createCueArchetype`. The model compiler's `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` picks a butt and a shaft from the family's two catalogues and draws length and mass from `CUE_BANDS`.

`packages/archetypes/src/internal/sport-implements/declareCue.ts#declareCue` turns those into three struts. The height of the axis, the quarter, half and end stations along it and the radius of each shaft half, taken from butt and tip together, are all computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) from laws the declaration states.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler) for geometry, frames and inertia, and the archetype reads them with `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
