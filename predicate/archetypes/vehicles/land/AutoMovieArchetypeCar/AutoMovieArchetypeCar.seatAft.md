# packages/archetypes/src/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.seatAft

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.seatAft

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeCar.ts#AutoMovieArchetypeCar.seatAft #5819cbb Opened the declaration, seatAftCarRecipe, its use in declareCarCabin and AutoMovieCoreModelCompiler.derive down to deriveModelDimension. -->

A caller asks here how far the seat reference point lies behind the ball of foot. Its only call is `packages/archetypes/src/internal/road-vehicle-geometry/seatAftCarRecipe.ts#seatAftCarRecipe`: the constant, linear and quadratic terms of SAE J1516's class A line, written for a result in metres with the height read per millimetre, are declared there and evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`. No arithmetic is left in the archetype package. The cabin declaration places the seats from this same recipe.
