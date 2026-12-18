# packages/archetypes/src/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.pedalPlane

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.pedalPlane

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.pedalPlane #a958783 Opened the declaration, pedalPlaneCarRecipe, its use in layoutCar and AutoMovieCoreModelCompiler.derive down to deriveModelDimension. -->

The pedal plane angle is a query of one published equation and keeps no state. It forwards to `packages/archetypes/src/internal/road-vehicle-geometry/pedalPlaneCarRecipe.ts#pedalPlaneCarRecipe`, which declares SAE J1516's equation 2 as a model law of three terms, the two height terms read per centimetre, and hands it to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. The compiler raises the powers, sums the terms and throws where the height gives no finite value. The car's layout reads the same recipe, so the SDK query and the built pedals cannot use different equations.
