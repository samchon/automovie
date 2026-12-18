# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang #8bcdffd Read the template, ledgeHang, GRIP, LEDGE_HANG_CUTS and baseSupport. -->

Motion template. It declares holding a two-handed ledge hang and returns the prepared action or its findings. `packages/motions/src/internal/ledge/ledgeHang.ts#ledgeHang` states one fixed phase of the authored hold, two grip contacts using `packages/motions/src/internal/ledge/GRIP.ts#GRIP` on the given frames, a free balance, a hanging ending and the cuts in `packages/motions/src/internal/ledge/LEDGE_HANG_CUTS.ts#LEDGE_HANG_CUTS`. The hanging posture under the grips is solved by `packages/motions/src/internal/base/baseSupport.ts#baseSupport`.
