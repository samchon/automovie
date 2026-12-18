# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass #a6b0da6 Opened the method, floorPoint.ts, playCourtRelease.ts, and courtHand.ts. -->

Motion template for a chest pass. Paths are under `packages/motions/src/`. It names the aim with `internal/locomotion/floorPoint.ts#floorPoint` and passes authored seconds, hip drop, lean, elbow preset, key table and aim to `internal/court-basketball/playCourtRelease.ts#playCourtRelease`; a hand's key goes through `internal/court-basketball/courtHand.ts#ballHand` or `#openHand`, which build records in arm lengths.

`playCourtRelease` declares the crouch, look, staged reaches, open hands and the launch, and hands them to `internal/layered-action/performLayered.ts#performLayered`. The compiler computes the arm poses and the ball's flight; the template only fills absent seconds with constants.
