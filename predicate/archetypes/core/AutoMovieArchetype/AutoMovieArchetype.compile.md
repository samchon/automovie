# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile #0fdb770 Opened compile, the constructor, readArchetypeOperation and createArchetypeBody. -->

The shared base of every family. It takes an `IAutoMovieModelDeclaration` and returns an admission holding an `AutoMovieArchetype`, or the compiler's findings unchanged.

It calls:

- `@automovie/core#AutoMovieCoreModelCompiler.compile`: model compiler. It places the parts and builds geometry, joints, sites, mass and contact data.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.constructor`: holds the compiled model. Through it:
  - `@automovie/core#AutoMovieCoreCompiledModel.prepare` and the reader's `pose`: model compiler, the rest pose.
  - `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`: holds data; unwraps the admission or throws it.
  - `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`: holds data; copies mass, centre and contact coefficients into a fresh body record.

The function itself only branches on success and casts the compiled model to the declared physics type.
