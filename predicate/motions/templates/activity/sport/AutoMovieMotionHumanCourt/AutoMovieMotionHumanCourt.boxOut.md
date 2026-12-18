# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.boxOut

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.boxOut

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.boxOut #b38b26b Opened the method, holdCourtStance.ts and floorPoint.ts. -->

Motion template for a box-out seal. Paths are under `packages/motions/src/`. It fills absent depth, pitch and relax with constants and passes them with the box-out hand keys, interrupts and an optional watched floor point (`internal/locomotion/floorPoint.ts#floorPoint`) to `internal/court-basketball/holdCourtStance.ts#holdCourtStance`.

That helper declares the crouch, the two raised palms and the optional look and calls `internal/layered-action/performLayered.ts#performLayered`. The compiler computes the pose; the template computes nothing.
