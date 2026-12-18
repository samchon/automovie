# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.jumpShot #3acf675 Opened the method, aerialCourse.ts, playCourtShot.ts, courtJump.ts and courtHand.ts. -->

Motion template for a jump shot. Paths are under `packages/motions/src/`. It restates the parameters and their defaults, names the jump's course with `internal/aerial/aerialCourse.ts#aerialCourse` and passes them with the key table to `internal/court-basketball/playCourtShot.ts#playCourtShot`.

That helper declares the jump through `internal/court-basketball/courtJump.ts#courtJump` (flight takeoff, arc and landing), phases scaled from the push and the recovery and as shares of the arc, the look, both arms' staged goals by `courtHand` and the launch, then calls `internal/layered-action/performLayered.ts#performLayered`. The arc's duration and every pose are computed by the compiler; the template computes nothing.
