# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver #af27277 Read the template, floorTurnOver, baseLieDown and measurePhaseLength. -->

Motion template. It declares turning a lying body over where it lies and returns the prepared action or its findings. `packages/motions/src/internal/floor/floorTurnOver.ts#floorTurnOver` states the quarter-turn ranges, the named arrival and the held rest, adds the side passed when the goal is the back or the front, and states the route with `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieDown`, naming the site of the surface when one is given. `packages/motions/src/internal/floor/prepareFloorBase.ts#prepareFloorBase` makes the route the base. The compiler reads the ranges with `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` and solves the route with `packages/motions/src/internal/base/baseLieDown.ts#baseLieDown`.
