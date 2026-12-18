# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.climbUp #4c11a75 Read the template and ledgeAscend. -->

Motion template. It declares getting from a hang to standing on top of the ledge and returns the prepared action or its findings. It is `packages/motions/src/internal/ledge/ledgeAscend.ts#ledgeAscend` with the climb-up family and a standing end, so the contact order and timing match the mantle and only the authored finish differs. The solving stays with `packages/motions/src/internal/base/baseSupport.ts#baseSupport`.
