# packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment.ts#AutoMovieArchetypeEnvironment.lift #0000000 Opened the public file, declareEnvironmentLift, drawElevator, the car, landing-door and call-plate producers with their declarations, and the archetype compile path. -->

`lift` returns a module that declares a lift as `IAutoMovieEnvironmentLift`: its car, landing doors, call station, shaft, landings, stops and rest stop.

The module calls `packages/archetypes/src/internal/environment-declaration/declareEnvironmentLift.ts#declareEnvironmentLift`, which calls:

- `packages/archetypes/src/internal/passenger-conveyance/drawElevator.ts#drawElevator`, which lists the offered cars and the doors each takes and draws them with `AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/archetypes/src/internal/passenger-conveyance/createElevatorLiftCar.ts#createElevatorLiftCar`, with `packages/archetypes/src/internal/passenger-conveyance/declareElevatorCab.ts#declareElevatorCab` and `packages/archetypes/src/internal/passenger-conveyance/declareElevatorLeaves.ts#declareElevatorLeaves`.
- `packages/archetypes/src/internal/passenger-conveyance/createElevatorLandingDoors.ts#createElevatorLandingDoors`, with the same leaves.
- `packages/archetypes/src/internal/passenger-conveyance/createElevatorCallPlate.ts#createElevatorCallPlate`, with `packages/archetypes/src/internal/passenger-conveyance/declareElevatorCall.ts#declareElevatorCall`.

Sizes and offsets that follow the drawn car are laws of `AutoMovieCoreModelCompiler.derive` (model compiler). The declarations turn their box lists into parts with `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes`, and each model is compiled by `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`. The shaft, floors, landings and travel are computed by the environment compiler.
