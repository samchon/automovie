# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.officeKit #0000000 Opened the public file, createOfficeKit, declareFurnishing and its helpers, the clearance table, the seed helpers and the four producers. -->

`officeKit` returns a room module that declares rows of desks with chairs, a filing cabinet and a bookcase as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createOfficeKit.ts#createOfficeKit`, which seeds with `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed` and unwraps with `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype` these models:

- the desk, `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#createTableArchetype`;
- the chair, `packages/archetypes/src/internal/seat-geometry/createSeat.ts#createSeat`;
- the filing cabinet, `packages/archetypes/src/internal/storage-mechanisms/createDrawerUnitArchetype.ts#createDrawerUnitArchetype`;
- the bookcase, `packages/archetypes/src/internal/storage-mechanisms/createBookcaseArchetype.ts#createBookcaseArchetype`.

It copies the forward clear floor from `packages/archetypes/src/internal/room-furnishing/ROOM_CLEARANCES.ts#ROOM_CLEARANCES` and hands the relations to `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing`. The model compiler builds each model; the environment compiler computes capacity, rows and places.
