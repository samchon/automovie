# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit #0000000 Opened the public file, createLivingRoomKit, declareFurnishing with refuseFurnishingGap, the seed helpers and the seat, table and bookcase producers. -->

`livingRoomKit` returns a room module that declares a sofa, a coffee table, two armchairs and a bookcase as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createLivingRoomKit.ts#createLivingRoomKit`. It builds the sofa and armchair with `packages/archetypes/src/internal/seat-geometry/createSeat.ts#createSeat`, the coffee table with `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#createTableArchetype` and the bookcase with `packages/archetypes/src/internal/storage-mechanisms/createBookcaseArchetype.ts#createBookcaseArchetype`, seeded by `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed` and unwrapped by `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`.

Its local `seat` states each armchair's relation across the coffee table; the gap is the stated one or its default, checked by `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#refuseFurnishingGap`. All pieces go to `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing`. The environment compiler computes the centring, the gaps and every place.
