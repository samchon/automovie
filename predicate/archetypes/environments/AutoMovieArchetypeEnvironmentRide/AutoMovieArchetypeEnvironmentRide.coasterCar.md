# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar #724ffd5 Opened the function, coasterCarEnvironmentRideArchetype, declareBoxes, readArchetypeOperation and the archetype compile path. -->

`coasterCar` is an archetype family without a measure to choose. It declares a single-seat ride car as five boxes with a `seat` site and a `boarding` surface, no physics and no motion, and returns `AutoMovieArchetype<CarAffordance, never, null>`.

It calls `packages/archetypes/src/internal/ride-vehicles/coasterCarEnvironmentRideArchetype.ts#coasterCarEnvironmentRideArchetype`, which holds the car's data: the body's width and depth, the seat's size, each box's size and anchors, the two finishes and the two sites.

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` belongs to the model compiler; the family states no unit for it to draw.
- `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes` builds the parts and connections by rearranging the box rows.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The family computes no number. Where each box and site stands follows from the stated anchors, which the model compiler resolves.
