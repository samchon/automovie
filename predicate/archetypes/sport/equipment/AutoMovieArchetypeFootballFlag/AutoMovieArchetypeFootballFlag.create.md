# packages/archetypes/src/sport/equipment/AutoMovieArchetypeFootballFlag.ts#AutoMovieArchetypeFootballFlag.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeFootballFlag.ts#AutoMovieArchetypeFootballFlag.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeFootballFlag.ts#AutoMovieArchetypeFootballFlag.create #ebe64c2 Opened the function, createFootballFlagArchetype, declareFootballFlag and the archetype compile path. -->

The flag of a flag football belt is an archetype family with no free dimension. `create` declares nothing itself and returns the `AutoMovieArchetype.IConstruction` of `packages/archetypes/src/internal/sport-implements/createFootballFlagArchetype.ts#createFootballFlagArchetype`.

That producer asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for an empty set of dimensions and gives it to `packages/archetypes/src/internal/sport-implements/declareFootballFlag.ts#declareFootballFlag`. The declaration is literal data: one fabric box sized by the family's three constants, hung by its top from the origin, three sites named by anchors, and a fixed mass. It calls no function and holds no arithmetic.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` then runs `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile`, and the constructed archetype reads the result through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`. No motion is stated anywhere on this path, and every placement and mass property is the model compiler's.
