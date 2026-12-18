# packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createWrench #65979b6 Opened the declaration, createWheelServiceWrench, compileWheelServicePart, WHEEL_SERVICE_SIZE and AXLE. -->

The socket wrench is stated in `packages/archetypes/src/internal/wheel-service/createWheelServiceWrench.ts#createWheelServiceWrench`, to which the public member forwards. Two lines in it are the tool's own definitions from the stock sizes: the recess is the fastener's radius plus a clearance, and the cranked bar's offset is what carries it past the tyre's face. Everything else is a list of a hex cup, its back, the extension and bar struts, their placements on the axle and the drive and power-grip sites. `packages/archetypes/src/internal/wheel-service/compileWheelServicePart.ts#compileWheelServicePart` passes the list to the compiler, which forms the hollow tube, places each part and derives the mass properties.
