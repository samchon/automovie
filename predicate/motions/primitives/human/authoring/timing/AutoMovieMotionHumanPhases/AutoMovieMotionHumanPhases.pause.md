# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.pause #ec5fa28 Opened the method and readHumanPhasePause.ts. -->

Motion primitive data read: it returns the seconds of a named pause as a `number`. It calls only `packages/motions/src/internal/phase-clock/readHumanPhasePause.ts#readHumanPhasePause`, which looks the name up among the four entries of the `HUMAN_TIMING_PAUSES` table. The value is the action's own timing data, independent of body, scene and neighbours.
