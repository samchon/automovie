# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.kitchenKit #0000000 Opened the public file, createKitchenKit, declareFurnishing and its helpers, the clearance table, the refusal and seed helpers and the three producers. -->

`kitchenKit` returns a room module that declares a wall run of refrigerator, counter, range and counter as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createKitchenKit.ts#createKitchenKit`, which refuses a cook count other than one or two with `packages/archetypes/src/internal/seeded-parameters/createArchetypeError.ts#createArchetypeError` and `packages/archetypes/src/internal/seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction`, and picks the aisle from `packages/archetypes/src/internal/room-furnishing/ROOM_CLEARANCES.ts#ROOM_CLEARANCES`.

It builds, seeded by `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed` and unwrapped by `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`, with `packages/archetypes/src/internal/cabinet-and-appliance/createRefrigeratorArchetype.ts#createRefrigeratorArchetype`, `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#createTableArchetype` and `packages/archetypes/src/internal/cabinet-and-appliance/createRangeArchetype.ts#createRangeArchetype`. The range is given the counter's recorded height, read from the compiled counter and passed on unchanged.

`packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing` receives the wall and next relations. The environment compiler places the run and judges the work aisle.
