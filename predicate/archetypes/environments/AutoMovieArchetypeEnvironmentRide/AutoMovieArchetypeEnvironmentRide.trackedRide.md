# packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

<!-- @evidenceReview ../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide #01accfe Opened the function, declareEnvironmentRide, the module type, draftEnvironmentContent, draftEnvironmentRide, admitRidePath, readRideCar, planRidePlatform, clearRidePlatforms, drawRideRails, buildRidePlatform, publishRide and AutoMovieCoreEnvironmentCompiler.compile. -->

`trackedRide` is an environment definition. It returns an `IAutoMovieEnvironmentModule<IAutoMovieEnvironmentRide>`: a function that yields the content of a ride. It builds no mesh, places nothing and states no motion.

The returned function calls `packages/archetypes/src/internal/environment-declaration/declareEnvironmentRide.ts#declareEnvironmentRide`, which only holds data: the rail gauge used when the input states none, the rails' width, height, segment count and finish, the one car named `carrier` with the input's model, boarding site and rest distance, and one station per named stop with the stated platform length, width, thickness and finish. It computes no value and calls no other function.

An environment declaration states that content in an entry. `packages/core/src/environment/AutoMovieCoreEnvironmentCompiler.ts#AutoMovieCoreEnvironmentCompiler.compile` (environment compiler) routes it through `packages/core/src/internal/environment-compiler/draftEnvironmentContent.ts#draftEnvironmentContent` to `packages/core/src/internal/environment-compiler/rides/draftEnvironmentRide.ts#draftEnvironmentRide`, where every value of the ride is computed:

- `rides/admitRidePath.ts#admitRidePath` measures the path and `rides/readRideCar.ts#readRideCar` reads the car's model and places it at rest.
- `rides/planRidePlatform.ts#planRidePlatform` sets each platform beside the car's threshold at its stop and makes it no shorter than the boarding site.
- `rides/clearRidePlatforms.ts#clearRidePlatforms` refuses a platform that overlaps another platform, the rails or a car along the path.
- `rides/drawRideRails.ts#drawRideRails` sweeps the two rails along the path, `rides/buildRidePlatform.ts#buildRidePlatform` builds each platform's solid and `rides/publishRide.ts#publishRide` writes the placements, the walkable space and the track in the world.

The motion that carries the car belongs to the motion compiler, which reads the published track.
