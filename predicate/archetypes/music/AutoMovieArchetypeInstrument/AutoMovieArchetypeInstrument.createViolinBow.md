# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createViolinBow #f76958d Opened the function, createViolinBow and the archetype compile path. -->

`createViolinBow` is an archetype family. It declares a full-size bow: stick, frog, head and hair ribbon, the `grip`, the two hair contacts and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` to `packages/archetypes/src/internal/stringed-instruments/createViolinBow.ts#createViolinBow`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), with no free dimension.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

All arithmetic is on constant figures. The connections that join frog, ribbon and head, the meshes, the mass properties and the three site frames are computed by the model compiler.
