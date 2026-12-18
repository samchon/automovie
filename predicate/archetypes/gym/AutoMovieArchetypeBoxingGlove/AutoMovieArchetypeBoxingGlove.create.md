# packages/archetypes/src/gym/AutoMovieArchetypeBoxingGlove.ts#AutoMovieArchetypeBoxingGlove.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBoxingGlove.ts#AutoMovieArchetypeBoxingGlove.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBoxingGlove.ts#AutoMovieArchetypeBoxingGlove.create #a1c3a54 Opened the function, createBoxingGloveArchetype, declareBoxingGlove, BOXING_GLOVE_BANDS, BOXING_GLOVE_WEIGHTS, BOXING_GLOVE_UNITS, BOXING_GLOVE_CUFF and the archetype compile path. -->

`create` is an archetype family. It declares a boxing glove lying on its palm: a fist box and a narrower cuff box behind it, the `wear` socket, the striking `face` and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createBoxingGloveArchetype.ts#createBoxingGloveArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which picks a weight's mass from `BOXING_GLOVE_WEIGHTS` and draws the fist and cuff sizes from `BOXING_GLOVE_BANDS`, in the units of `BOXING_GLOVE_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareBoxingGlove.ts#declareBoxingGlove`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the cuff's width and height, the `BOXING_GLOVE_CUFF` share of the fist's.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The connections that put the cuff behind the fist, the meshes, the mass properties and both site frames are computed by the model compiler.
