# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.mantle #9957dcc Read the template, ledgeAscend and baseSupport. -->

Motion template. It declares pressing over a ledge from a hang to finish crouched on top, and returns the prepared action or its findings. `packages/motions/src/internal/ledge/ledgeAscend.ts#ledgeAscend`, given the mantle family and a crouched end, states five fixed phases from the authored seconds, grip contacts that end at `handsFree`, foot contacts that begin in the authored order and the authored posture keys. It computes nothing; `packages/motions/src/internal/base/baseSupport.ts#baseSupport` solves the body through these supports.
