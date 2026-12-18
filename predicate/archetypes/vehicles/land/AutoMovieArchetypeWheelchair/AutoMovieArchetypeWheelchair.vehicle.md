# packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.vehicle

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.vehicle

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelchair.ts#AutoMovieArchetypeWheelchair.vehicle #379caa4 Opened the declaration, vehicleWheelchairArchetype and AutoMovieArchetype.affordance. -->

A wheelchair drives as a differential vehicle, and this function states which of its parts do so. It forwards to `packages/archetypes/src/internal/vehicle-structures/vehicleWheelchairArchetype.ts#vehicleWheelchairArchetype`. That reader names the `leftSpin` and `rightSpin` sites, gives each the radius that is half the chair's wheel diameter, and states the root's distance ahead of the rear axle as the negated coordinate of the compiled left spin. The chair's placement and sizes come from the finished model; no mesh, mass or position is computed here.
