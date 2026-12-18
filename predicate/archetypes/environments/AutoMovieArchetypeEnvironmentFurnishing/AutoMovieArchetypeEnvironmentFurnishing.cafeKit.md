# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.cafeKit #0000000 Opened the public file, createCafeKit, declareFurnishing and its helpers, the seed helpers, and the table and seat producers. -->

`cafeKit` returns a room module that declares a service counter and rows of one table and two chairs as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createCafeKit.ts#createCafeKit`, which:

- seeds each model with `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed`;
- builds the counter and table with `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#createTableArchetype` and the chair with `packages/archetypes/src/internal/seat-geometry/createSeat.ts#createSeat`, unwrapped by `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`;
- states the pieces' wall, at and beside relations and the service approach, and hands them to `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing` with `furnishingAisle` and `furnishingSource`.

The producers declare through `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#declareTable` and `packages/archetypes/src/internal/seat-geometry/createSeat.ts#declareSeat`, and the model compiler builds the models. The rows, their capacity and every place are computed by the environment compiler.
