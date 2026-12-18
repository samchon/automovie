# packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

## @evidence ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack

<!-- @evidenceReview ../../../../../packages/archetypes/src/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createJack #4eb1236 Opened the declaration, createWheelServiceJack, declareBoxes, declareBars, compileWheelServicePart and WHEEL_SERVICE_SIZE. -->

For the rack jack the member calls `packages/archetypes/src/internal/wheel-service/createWheelServiceJack.ts#createWheelServiceJack` and nothing else. The base, the four guide walls, the rack and the saddle are box rows rewritten by `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes`; the pinion shaft, crank arm and grip are bar rows for `packages/archetypes/src/internal/vehicle-structures/declareBars.ts#declareBars`. The rack's length is the height left under the hub's carrier, and the slider follows the crank by a ratio of the stated rise over one turn, both declared from named sizes. The compiler, reached through `packages/archetypes/src/internal/wheel-service/compileWheelServicePart.ts#compileWheelServicePart`, places the parts and resolves the joint coupling and the handle and saddle frames.
