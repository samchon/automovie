# packages/archetypes/src/props/equipment/AutoMovieArchetypeSpectacles.ts#AutoMovieArchetypeSpectacles.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSpectacles.ts#AutoMovieArchetypeSpectacles.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSpectacles.ts#AutoMovieArchetypeSpectacles.create #692c48a Opened the function, createSpectaclesArchetype with its local helper, drawWearable, the Core law evaluator and AutoMovieArchetype.compile. -->

A spectacles family: a flat front box, two temple struts running back from its ends, a bridge `hold`, a nose `wear` socket and a composite mass. The result is `AutoMovieArchetype.IConstruction`, at rest.

`create` forwards to `packages/archetypes/src/internal/wearable-geometry/createSpectaclesArchetype.ts#createSpectaclesArchetype`. Its calls are `wearable-geometry/drawWearable.ts#drawWearable`, which names the spectacle bands; `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for width, height, temple depth and mass; `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) for the temples' place flush with the front's ends and for the two heights taken as shares of the drawn height, stated through the file's `rise`; and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which reaches `AutoMovieCoreModelCompiler.compile` (model compiler).

The right temple's place and the temples' run to the back only change the sign of a value, and the temple radius halves a constant. The meshes, connections, frames and mass properties come from the compiler.

For an admitted pair of spectacles the constructor in `core/AutoMovieArchetype.ts` reads Core's results only: the reader of `AutoMovieCoreCompiledModel.prepare`, its pose with nothing set (model compiler), unwrapped by `readArchetypeOperation`, and a body record copied by `createArchetypeBody`.
