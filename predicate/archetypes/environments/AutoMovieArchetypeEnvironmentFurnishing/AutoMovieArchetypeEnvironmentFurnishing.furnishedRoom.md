# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentFurnishing.ts#AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom #0000000 Opened the public file, createFurnishedRoom with its helpers, declareFurnishing with its helpers and the refusal functions. -->

`furnishedRoom` returns a module that declares a room of authored pieces and their relations as `IAutoMovieEnvironmentFurnishing`.

The module calls `packages/archetypes/src/internal/room-furnishing/createFurnishedRoom.ts#createFurnishedRoom`. Its `check` and `isEarlier` refuse a relation that names no earlier piece, `relate` renames each relation to the environment compiler's, and `reserve` renames each clearance's sides. It takes the aisle from `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#furnishingAisle` and models from `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#furnishingSource`, with `packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#furnishingOrigin` for a stated origin.

`packages/archetypes/src/internal/room-furnishing/declareFurnishing.ts#declareFurnishing` then checks the room is positive, matches overrides to role names, and copies the pieces and kept-clear areas, refusing through `packages/archetypes/src/internal/seeded-parameters/createArchetypeError.ts#createArchetypeError` and `packages/archetypes/src/internal/seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction`.

Every position is computed by the environment compiler from the relations.
