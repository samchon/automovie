# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.bedroomKit #0000000 Opened the public file, createBedroomKit, declareFurnishing with refuseFurnishingGap, the clearance table, the seed helpers and the bed and storage producers. -->

`bedroomKit` returns a room module that declares a bed, a wardrobe and a chest with their clear floors as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createBedroomKit.ts#createBedroomKit`. It builds the bed with `packages/archetypes/src/internal/bed-geometry/createPlatformBedArchetype.ts#createPlatformBedArchetype`, the wardrobe with `packages/archetypes/src/internal/storage-mechanisms/createHingedCabinetArchetype.ts#createHingedCabinetArchetype` and the chest with `packages/archetypes/src/internal/storage-mechanisms/createDrawerUnitArchetype.ts#createDrawerUnitArchetype`, seeded by `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed` and unwrapped by `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`.

It copies the side and front clearances from `packages/archetypes/src/internal/room-furnishing/ROOM_CLEARANCES.ts#ROOM_CLEARANCES`, takes the stated chest gap or its default, and passes `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#refuseFurnishingGap` and the relations to `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing`.

The model compiler builds the furniture; the environment compiler computes every place.
