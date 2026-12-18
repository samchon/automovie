# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

Motion template for an athletic ready stance. Paths are under `packages/motions/src/`. It restates the parameters with constant defaults, watches `floorPoint(at)` frozen or the opponent's sternum live, and passes the ready hand keys and interrupts to `internal/court-basketball/holdCourtStance.ts#holdCourtStance`.

The helper declares crouch, palms and look and calls `internal/layered-action/performLayered.ts#performLayered`. The compiler computes the pose; the template computes nothing.
