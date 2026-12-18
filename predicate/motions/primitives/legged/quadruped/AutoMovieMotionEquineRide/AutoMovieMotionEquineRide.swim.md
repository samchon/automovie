# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.swim #e7be45b Opened AutoMovieMotionEquineRide.ts, EQUINE_STROKES.ts, EQUINE_LIMB_LINKS.ts and prepareMovements.ts. -->

Motion primitive for swimming. It declares a `swim` figure with each limb's stroke, diagonal pairs half a cycle apart, and the authored neck raise.

Its nested `stroke` pairs the measured joint angles of `packages/motions/src/internal/equine-posture/EQUINE_STROKES.ts#EQUINE_STROKES` with the links of `packages/motions/src/internal/equine-posture/EQUINE_LIMB_LINKS.ts#EQUINE_LIMB_LINKS`; it interpolates nothing. Stroking and buoyancy are computed by the compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands legged movements to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which refuses `figures` today.
