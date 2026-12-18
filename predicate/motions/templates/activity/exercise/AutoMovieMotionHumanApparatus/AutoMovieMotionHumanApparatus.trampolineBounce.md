# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.trampolineBounce

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.trampolineBounce

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.trampolineBounce #76f757b Read the method, apparatusTrampolineBounce and defineHumanCuts. -->

Motion template for repeated bouncing. `packages/motions/src/internal/apparatus/apparatusTrampolineBounce.ts#apparatusTrampolineBounce` declares, for each of `count` bounces, a push through `AutoMovieMotionHumanFlight.takeoff` with a spring bed and a rebound launch, then a flight through `AutoMovieMotionHumanFlight.arc`, and finally `AutoMovieMotionHumanFlight.land`. Push and flight phase lengths are the durations of those operations, and the last phase ends at the authored second. It states cuts with `packages/motions/src/internal/action-cuts/defineHumanCuts.ts#defineHumanCuts`. The compiler has no duration law for `flightTakeoff` or `flightLand` yet, so it refuses this timing until that service exists.
