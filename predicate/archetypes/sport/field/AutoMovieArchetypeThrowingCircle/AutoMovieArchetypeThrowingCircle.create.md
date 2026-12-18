# packages/archetypes/src/sport/field/AutoMovieArchetypeThrowingCircle.ts#AutoMovieArchetypeThrowingCircle.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeThrowingCircle.ts#AutoMovieArchetypeThrowingCircle.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeThrowingCircle.ts#AutoMovieArchetypeThrowingCircle.create #ee7f37a Opened the function, createThrowingCircleArchetype, declareThrowingCircle, THROWING_CIRCLE_BANDS and the archetype compile path. -->

`create` is the archetype family of a field event's throwing place: a thin round disc with a `circle` surface, or for the javelin a length of runway with an `arc` surface, each with a mass. It returns `AutoMovieArchetype.IConstruction` and declares no throw.

It forwards to `packages/archetypes/src/internal/sport-implements/createThrowingCircleArchetype.ts#createThrowingCircleArchetype`. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws the chosen event's figures from `THROWING_CIRCLE_BANDS`, the rules' data.

`packages/archetypes/src/internal/sport-implements/declareThrowingCircle.ts#declareThrowingCircle` branches on the event and declares. The runway's length is four of its drawn widths, computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), as is the disc's station radius from its drawn diameter. Every other figure is passed through or a family constant; the tube is sampled by the compiler.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler) and constructs the result with `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
