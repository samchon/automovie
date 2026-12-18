# packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.building #0000000 Opened the public file, declareEnvironmentBuilding with declareOutline, declareBuildingDoor, deriveArchetypeSeed and the door producer. -->

`building` returns a module that declares a building's levels, rooms, openings and stairs, or an exterior mass, as `IAutoMovieEnvironmentBuilding` or `IAutoMovieEnvironmentMass`. It computes no layout.

The module calls `packages/archetypes/src/internal/environment-declaration/declareEnvironmentBuilding.ts#declareEnvironmentBuilding`, which:

- copies each footprint with `declareOutline` and states defaults for storey height, wall and slab thickness and colors (`packages/archetypes/src/internal/environment-declaration/SPAN_THICKNESS.ts#SPAN_THICKNESS`);
- for a door opening calls `packages/archetypes/src/internal/environment-declaration/declareBuildingDoor.ts#declareBuildingDoor` with a seed from `packages/archetypes/src/internal/seeded-parameters/deriveArchetypeSeed.ts#deriveArchetypeSeed`.

`declareBuildingDoor` builds the stock hinged door with `packages/archetypes/src/internal/building-openings/createDoorArchetype.ts#createDoorArchetype`, whose declaration the model compiler compiles, and renames its hinge to `leaf`. The wall positions, openings, slabs and stair flights are computed by the environment compiler.
