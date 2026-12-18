# packages/archetypes/src/sport/field/AutoMovieArchetypeIcePatch.ts#AutoMovieArchetypeIcePatch.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeIcePatch.ts#AutoMovieArchetypeIcePatch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeIcePatch.ts#AutoMovieArchetypeIcePatch.create #8499c69 Opened the function, createIcePatchArchetype, declareIcePatch, the band helpers and the archetype compile path. -->

The ice patch's archetype family: one level slab of ice with a `surface` contact, its mass left to the material's density. The function returns `AutoMovieArchetype.IConstruction` and states no sliding.

`create` calls `packages/archetypes/src/internal/sport-implements/createIcePatchArchetype.ts#createIcePatchArchetype`. That fills in the stock footprint for any extent the author left out and fixes each as a band of equal ends with `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, recorded by `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`; a reversed or invalid figure is refused, not adjusted. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) admits them.

`packages/archetypes/src/internal/sport-implements/declareIcePatch.ts#declareIcePatch` passes width, length and thickness straight into a box and its surface site, with no arithmetic and no call, and states density and material.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` reaches `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), which computes the mass from the density, then `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
