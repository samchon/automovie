# packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWheel #1165adf Opened the declaration, createWheelServiceWheel, compileWheelServicePart, WHEEL_SERVICE_SIZE, AXLE and the compiler entries. -->

A detachable tyre and rim are declared as two revolved rings. The member forwards the id to `packages/archetypes/src/internal/wheel-service/createWheelServiceWheel.ts#createWheelServiceWheel`, which lists each ring's profile points from the stock radius, rim, bore, shoulder and width, sets both on the axle with `packages/archetypes/src/internal/vehicle-structures/AXLE.ts#AXLE`, and names the bore socket and two mirrored hook grips. The part is finished by `packages/archetypes/src/internal/wheel-service/compileWheelServicePart.ts#compileWheelServicePart`: `AutoMovieCoreModelCompiler.draw` admits the one mass and `AutoMovieArchetype.compile` forms the rings, their mass properties and the site frames.
