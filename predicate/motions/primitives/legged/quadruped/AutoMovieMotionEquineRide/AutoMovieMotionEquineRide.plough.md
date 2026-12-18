# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.plough

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.plough

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineRide.ts#AutoMovieMotionEquineRide.plough #d3dbfed Opened AutoMovieMotionEquineRide.ts and prepareMovements.ts. -->

Motion primitive for drawing a walking plough. It declares a `drawn` movement that couples at the plough's coupling, rests on share and right handle, and works each authored furrow with the share, entering over two feet.

It calls only array mapping; the entry length is a unit conversion of a literal. Levelling, lifting at the headlands and the dragged path are compiler work; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `drawn` case yet.
