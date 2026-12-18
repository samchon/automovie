# packages/archetypes/src/architecture/building/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeElevator.ts#AutoMovieArchetypeElevator.create #cacd1d8 Opened the function, createElevatorArchetype, drawElevator, declareElevatorCab, declareElevatorLeaves, declareElevatorCall, declareBoxes, the lift's bands, cars, doors, units, wall and leaf constants and the archetype compile path. -->

`create` is an archetype family. It declares a lift car at a landing: floor, roof, walls, header and returns, two sliding door leaves, a landing call button, the `entrance` and `floor` sites, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/passenger-conveyance/createElevatorArchetype.ts#createElevatorArchetype`, which computes no value and calls:

- `packages/archetypes/src/internal/passenger-conveyance/drawElevator.ts#drawElevator`, which states the car heights and the doors lower than each car as choices and hands them with the lift's bands to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/archetypes/src/internal/passenger-conveyance/declareElevatorCab.ts#declareElevatorCab`, `declareElevatorLeaves.ts#declareElevatorLeaves` and `declareElevatorCall.ts#declareElevatorCall` beside it, which build the rows, joints and sites. Every size and place that follows from the drawn car and door, the leaves' travel among them, is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes`, which only rearranges the rows.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The walls, call station and joint frames are placed by the model compiler.
