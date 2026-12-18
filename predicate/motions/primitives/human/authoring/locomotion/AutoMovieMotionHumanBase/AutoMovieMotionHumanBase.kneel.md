# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneel

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneel

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.kneel #6c5e9d9 Read the whole method. -->

Motion primitive. It returns the constant declaration `{ type: "kneel", props: {} }`: stay kneeling as entered. Which knees bear, and the posture, come from the entry that the motion compiler reads in `packages/motions/src/internal/base/baseKneel.ts#baseKneel`, from this `IAutoMovieMotionHumanPartKneel`: it admits only a kneeling entry and holds it.
