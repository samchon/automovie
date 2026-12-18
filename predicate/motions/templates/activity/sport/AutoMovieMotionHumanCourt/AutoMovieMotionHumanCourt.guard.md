# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.guard #9d09cff Opened the method and playCourtGuard.ts. -->

Motion template for defending a line. Paths are under `packages/motions/src/`. It returns the result of `internal/court-basketball/playCourtGuard.ts#playCourtGuard`, which declares a walking travel to a point on the attacker-to-goal line, a live look at the attacker and an optional raised contest hand (`contestPalm`, `contestElbow`), with the reaction lag as a skill-range declaration, and hands it to `internal/layered-action/performLayered.ts#performLayered`.

The path, gait and reach are computed by the compiler; the template computes nothing.
