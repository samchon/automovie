# packages/archetypes/src/props/equipment/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeChoppingBlock.ts#AutoMovieArchetypeChoppingBlock.create #cb0be28 Opened the public method, createChoppingBlockArchetype, its bands and the archetype constructor. -->

The chopping block is an Archetype family with one upright cylinder, its placement on the ground, a top surface and wood mass. The method returns `AutoMovieArchetype.IConstruction<Affordance, Dimension>`; splitting wood on it is no part of the declaration.

`internal/handheld-accessories/createChoppingBlockArchetype.ts#createChoppingBlockArchetype` writes the request and the records. `CHOPPING_BLOCK_UNITS` is data and `CHOPPING_BLOCK_BANDS` states staged ranges with `core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `#AutoMovieArchetypeBand.of`, each a record made by `internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The surface is as wide and deep as twice the drawn radius, which `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` states as a law for `AutoMovieCoreModelCompiler.derive` (model compiler).

Radius, height and mass come from the Model compiler's `AutoMovieCoreModelCompiler.draw`.

Through `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` the block reaches `AutoMovieCoreModelCompiler.compile`, which stands the round on its foot. Three further readers serve the subject and add no figure: `AutoMovieCoreCompiledModel.prepare`, `internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
