# packages/archetypes/src/sport/equipment/AutoMovieArchetypeWaterPoloBall.ts#AutoMovieArchetypeWaterPoloBall.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeWaterPoloBall.ts#AutoMovieArchetypeWaterPoloBall.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeWaterPoloBall.ts#AutoMovieArchetypeWaterPoloBall.create #13367e6 Opened create, createWaterPoloBallArchetype, declareWaterPoloBall and the two bands. -->

A family function for the water polo ball: a sphere about the origin, a one-hand grip, a top point and a mass.

It only calls `packages/archetypes/src/internal/ball-equipment/createWaterPoloBallArchetype.ts#createWaterPoloBallArchetype`, which draws circumference and mass with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, calls `packages/archetypes/src/internal/ball-equipment/declareWaterPoloBall.ts#declareWaterPoloBall` and compiles through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

The rules state a circumference, so both the radius and the grip's aperture follow from it. Each is its own `AutoMovieCoreModelCompiler.derive` law over the drawn circumference.
