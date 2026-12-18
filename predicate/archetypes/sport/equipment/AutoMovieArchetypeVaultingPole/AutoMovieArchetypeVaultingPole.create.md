# packages/archetypes/src/sport/equipment/AutoMovieArchetypeVaultingPole.ts#AutoMovieArchetypeVaultingPole.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeVaultingPole.ts#AutoMovieArchetypeVaultingPole.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeVaultingPole.ts#AutoMovieArchetypeVaultingPole.create #e225d70 Opened the function, createVaultingPoleArchetype, declareVaultingPole, VAULTING_POLE_BANDS and the archetype compile path. -->

`create` declares a vaulting pole in its archetype family: one tube that bends between the plant end and the upper hand, the `tip`, two grip bands and the whole-shaft bar, and a mass. It returns `AutoMovieArchetype.IConstruction` and states the bend's joints only, no vault.

The single call is `packages/archetypes/src/internal/sport-implements/createVaultingPoleArchetype.ts#createVaultingPoleArchetype`:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) takes the series' length from the family's catalogue and draws the other figures from `VAULTING_POLE_BANDS`.
- `packages/archetypes/src/internal/sport-implements/declareVaultingPole.ts#declareVaultingPole` declares a strut and a `bends` entry. The bend's length and the heights of the two grip bands combine the drawn length, hold and spacing, and the pole's radius halves the drawn diameter, so `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) computes them. How the bend is divided into links is not stated by the family beyond its limits and halving count.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, leading to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), which tessellates the bend into hinged links, places the sites on them and computes mass properties. The constructor behind it calls `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
