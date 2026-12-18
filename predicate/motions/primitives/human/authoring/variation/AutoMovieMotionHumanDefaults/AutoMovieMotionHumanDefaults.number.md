# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.number

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.number

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.number #922c720 Opened both overloads, defaultsNumber.ts, defaultsValue.ts and settleHumanQuantity.ts. -->

Motion primitive naming a shared default as a number. With the key alone it returns `IAutoMovieMotionHumanPhasesDefault`, the props tagged `default`, and calls nothing; the compiler settles the tag in `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity`, which calls `packages/motions/src/internal/defaults/defaultsValue.ts#defaultsValue`.

With a context it returns `IAutoMovieMotionHumanDefault.INumbered` from `packages/motions/src/internal/defaults/defaultsNumber.ts#defaultsNumber`, which runs that same compiler reader and refuses a list-valued entry. The overload adds no calculation of its own.
