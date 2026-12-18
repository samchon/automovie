# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.layup

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.layup

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.layup #821bbec Opened the method with its local shot builder, playCourtShot.ts, courtJump.ts and aerialCourse.ts. -->

Motion template for a layup. Paths are under `packages/motions/src/`. A local builder chooses one-foot or two-foot constants for the depth, push and recovery and declares the shot with `internal/court-basketball/playCourtShot.ts#declareCourtShot`, taking a preserved running course or `internal/aerial/aerialCourse.ts#aerialCourse`. With `feet` given it calls `internal/layered-action/performLayered.ts#performLayered`; without it the declaration offers the two-foot shot and, when the body bears on one foot, the one-foot shot.

The choice by bearing foot and every pose belong to the compiler; the template computes nothing.
