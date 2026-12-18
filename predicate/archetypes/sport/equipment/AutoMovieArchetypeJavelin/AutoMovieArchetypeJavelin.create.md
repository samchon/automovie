# packages/archetypes/src/sport/equipment/AutoMovieArchetypeJavelin.ts#AutoMovieArchetypeJavelin.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeJavelin.ts#AutoMovieArchetypeJavelin.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeJavelin.ts#AutoMovieArchetypeJavelin.create #0fbcc19 Opened the function, createJavelinArchetype, declareJavelin, JAVELIN_BANDS and the archetype compile path. -->

`create` is the javelin's archetype family. It declares a shaft in two lengths meeting at the centre of gravity, a weightless cord grip around that point, `grip` and `point` sites, and a mass with its balance point. No throw is stated. The result is `AutoMovieArchetype.IConstruction`.

Its only call is `packages/archetypes/src/internal/sport-implements/createJavelinArchetype.ts#createJavelinArchetype`:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) resolves the category and draws length, diameter, balance and mass from `JAVELIN_BANDS`, the family's read figures.
- `packages/archetypes/src/internal/sport-implements/declareJavelin.ts#declareJavelin` declares the model. The cord's diameter over the shaft, the shaft's and cord's radii and the two ends of the cord either side of the balance come from `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The tail starts on the shaft by anchor.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` runs `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), which also places the mass so that it balances where declared. The archetype is read back through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
