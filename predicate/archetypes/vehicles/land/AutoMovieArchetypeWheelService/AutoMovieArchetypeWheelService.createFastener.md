# packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createFastener #dd9d38e Opened the declaration, createWheelServiceFastener, compileWheelServicePart, WHEEL_SERVICE_SIZE and AXLE. -->

This member produces the single hex nut assembly that holds the wheel. Its whole body is a call of `packages/archetypes/src/internal/wheel-service/createWheelServiceFastener.ts#createWheelServiceFastener`: a stem strut and a six-sided tube head, the head joined to the stem's end, one `crank` joint carrying both about the axle, and the mounting and drive sockets. Sizes are read from the stock table and no coordinate is worked out. `packages/archetypes/src/internal/wheel-service/compileWheelServicePart.ts#compileWheelServicePart` then compiles it with its stated mass, so the turned position of the drive site follows from the compiled joint.
