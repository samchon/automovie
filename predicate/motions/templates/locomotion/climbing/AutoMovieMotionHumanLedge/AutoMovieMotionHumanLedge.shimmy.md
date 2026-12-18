# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

Motion template. It declares moving along a ledge by one grip pair and returns the prepared action or its findings. `packages/motions/src/internal/ledge/ledgeShimmy.ts#ledgeShimmy` states five authored fixed phases and four grip windows, the leading hand then the other, chosen with `packages/motions/src/internal/ledge/OTHER_SIDE.ts#OTHER_SIDE`, and the cuts in `packages/motions/src/internal/ledge/LEDGE_SHIMMY_CUTS.ts#LEDGE_SHIMMY_CUTS`. The body's weight over the moving grips is computed by `packages/motions/src/internal/base/baseSupport.ts#baseSupport`.
