# packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown #5e0ebef Read the template and hangDrop. -->

Motion template. It declares letting go of a ledge and landing below it, and returns the prepared action or its findings. It states nothing of its own: the context goes to `packages/motions/src/internal/ladder-tree-climb/hangDrop.ts#hangDrop`, the same drop a tree branch uses. Because its landing phase is a land operation that `packages/motions/src/internal/motion-compiler/timing/timeHumanOperation.ts#timeHumanOperation` cannot time, the compiler refuses this action for now.
