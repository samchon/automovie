# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieOnSurface #457c875 Read the template, floorLieOnSurface, baseLieOn and measurePhaseLength. -->

Motion template. It declares lying down on a raised surface from its edge, or sitting back up, and returns the prepared action or its findings. `packages/motions/src/internal/floor/floorLieOnSurface.ts#floorLieOnSurface` states the arrivals, a provisional ranged second count per stage and the part from `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lieOn`, then prepares it with `packages/motions/src/internal/floor/prepareFloorBase.ts#prepareFloorBase`. The prop's surface is read and the transition solved by `packages/motions/src/internal/base/baseLieOn.ts#baseLieOn`, with seconds settled by `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength`.
