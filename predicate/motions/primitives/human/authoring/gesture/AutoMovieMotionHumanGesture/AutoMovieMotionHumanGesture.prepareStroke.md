# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.ts#AutoMovieMotionHumanGesture.prepareStroke #ce9fe75 Opened declareHumanGesture, declareGestureArm, declareGesturePlace, declareGestureTouch, declareGestureEmblem, declareGestureJoints, GESTURE_STROKES, GESTURE_ARMS, GESTURE_TEMPO, GESTURE_AMPLITUDE, declareHumanReachMeet, declareHumanTargetFrame, and the compiler's prepareHumanOperand, reachArm, reachBoth, reachPoint, prepareHumanHandSequence, prepareHumanRepeatedStroke, measurePhaseLength and measurePhaseTravel. -->

Motion primitive for a gesture. It returns `IAutoMovieMotionHumanGesture.IStroke`: a clock of four phases and the operands on them. Its one call is `packages/motions/src/internal/human-gesture/declareHumanGesture.ts#declareHumanGesture`, which builds the declaration.

That builder reads the authored data `packages/motions/src/internal/human-gesture/GESTURE_STROKES.ts#GESTURE_STROKES`, `packages/motions/src/internal/human-gesture/GESTURE_ARMS.ts#GESTURE_ARMS` and `packages/motions/src/internal/human-gesture/GESTURE_TEMPO.ts#GESTURE_TEMPO`, and calls these builders:

- `packages/motions/src/internal/human-gesture/declareGestureJoints.ts#declareGestureJoints`, joint-angle operands.
- `packages/motions/src/internal/human-gesture/declareGestureArm.ts#declareGestureArm`, one reach operand, with `packages/motions/src/internal/human-gesture/declareGesturePlace.ts#declareGesturePlace` for the hand's frame in the performer's measures and the data `packages/motions/src/internal/human-gesture/GESTURE_AMPLITUDE.ts#GESTURE_AMPLITUDE`.
- `packages/motions/src/internal/human-gesture/declareGestureTouch.ts#declareGestureTouch`, a reach to a face site.
- `packages/motions/src/internal/reach/declareHumanReachMeet.ts#declareHumanReachMeet`, two hands to one site.
- `packages/motions/src/internal/human-gesture/declareGestureEmblem.ts#declareGestureEmblem`, finger angles.
- `packages/motions/src/internal/reference-frames/declareHumanTargetFrame.ts#declareHumanTargetFrame`, the pointed target.

All of them arrange records. Mirroring by side and the phase names restate the arguments.

The values that depend on the body or the scene are computed by the compiler. Phase seconds are settled in `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength`, with hand travel from `packages/motions/src/internal/phase-clock/measurePhaseTravel.ts#measurePhaseTravel`. `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` sends the operands to `packages/motions/src/internal/reach/reachArm.ts#reachArm`, `packages/motions/src/internal/reach/reachBoth.ts#reachBoth`, `packages/motions/src/internal/reach/reachPoint.ts#reachPoint`, `packages/motions/src/internal/gesture-vocabulary/phrases/prepareHumanHandSequence.ts#prepareHumanHandSequence` and `packages/motions/src/internal/repeat-placement/prepareHumanRepeatedStroke.ts#prepareHumanRepeatedStroke`.
