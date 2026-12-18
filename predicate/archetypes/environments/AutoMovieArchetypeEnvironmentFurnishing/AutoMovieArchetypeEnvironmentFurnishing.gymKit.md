# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.gymKit #0000000 Opened the public file, createGymKit, declareFurnishing and its helpers, the seed helpers, and the bench and dumbbell producers. -->

`gymKit` returns a room module that declares rows of one bench with a dumbbell on each side as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createGymKit.ts#createGymKit`, which builds the bench with `packages/archetypes/src/internal/load-models/createBenchArchetype.ts#createBenchArchetype` and the dumbbell with `packages/archetypes/src/internal/load-models/createDumbbellArchetype.ts#createDumbbellArchetype`, each seeded by `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed` and unwrapped by `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`.

Their declarations are `packages/archetypes/src/internal/load-models/declareBench.ts#declareBench` and `packages/archetypes/src/internal/load-models/declareDumbbell.ts#declareDumbbell`, compiled by the model compiler. The kit states one group with its count and aisle and hands it to `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing`. The environment compiler computes capacity and places.
