# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value #25f74df Opened the method and defaultsValue.ts. -->

Motion primitive entry to the compiler's default reader. It returns `IAutoMovieMotionHumanDefault.IValued`, the value and the use to report, from `packages/motions/src/internal/defaults/defaultsValue.ts#defaultsValue`, and computes nothing itself. That reader is the one the compiler runs when it settles a default: it takes the latest override among the parts beneath, else scales the entry by the context's stature or the load, else returns the stated value.
