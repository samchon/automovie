# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.override

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.override

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.override #eba9313 Opened both overloads, prepareDefaults.ts, the defaults dispatch of prepareHumanOperand.ts and defaultsValue.ts. -->

Motion primitive declaring replacement defaults for one occurrence. With the overrides alone it returns `IAutoMovieMotionHumanPartDefaults`, type `defaults`, and calls nothing; the compiler replaces the values before the clock runs, so `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` prepares an empty part for the operand.

With a context it returns `IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>` from the compiler's `packages/motions/src/internal/motion-compiler/occurrence/prepareDefaults.ts#prepareDefaults`, which checks each key, value kind and citation and carries the values as overridden uses that `packages/motions/src/internal/defaults/defaultsValue.ts#defaultsValue` reads from the parts beneath.
