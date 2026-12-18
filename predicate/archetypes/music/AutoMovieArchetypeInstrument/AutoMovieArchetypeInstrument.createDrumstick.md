# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createDrumstick #1179489 Opened the function, the percussion createDrumstick and the archetype compile path. -->

`createDrumstick` is an archetype family. It declares a wooden drumstick: shaft, tapered neck and bead, the `grip`, the bead's `face` and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` to `packages/archetypes/src/internal/percussion-geometry/createDrumstick.ts#createDrumstick`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), with no free dimension.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

All arithmetic is on constant figures. The bead's placement, the neck reaching it, the meshes, the mass properties and both site frames are computed by the model compiler.
