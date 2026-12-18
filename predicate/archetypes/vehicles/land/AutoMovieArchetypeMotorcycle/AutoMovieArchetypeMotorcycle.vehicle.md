# packages/archetypes/src/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.vehicle

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.vehicle

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeMotorcycle.ts#AutoMovieArchetypeMotorcycle.vehicle #27f06a3 Opened vehicleMotorcycleArchetype, sumArchetypeTerms, AutoMovieCoreModelCompiler.derive and the two-wheel vehicle interface. -->

A reader that states the two-wheel sheet of an already compiled motorcycle. `packages/archetypes/src/internal/vehicle-structures/vehicleMotorcycleArchetype.ts#vehicleMotorcycleArchetype` copies the drawn `wheelbase` from the model's dimensions, places the root at its middle, which is how the family declared the model, by stating half the wheelbase to `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` to evaluate, and copies the lean limit `MOTORCYCLE_LEAN`. The wheel list is empty and no fork or caster is named, because the producer declares neither a spinning nor a steering part. Those two are its only calls. Turning a path into lean, steering and wheel travel belongs to the motion compiler that reads this sheet.
