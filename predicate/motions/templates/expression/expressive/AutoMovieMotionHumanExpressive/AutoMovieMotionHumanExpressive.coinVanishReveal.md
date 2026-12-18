# packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.coinVanishReveal

## @evidence ../../../../../../packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.coinVanishReveal

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.coinVanishReveal #6105832 Opened expressiveCoinVanishReveal.ts, EXPRESSIVE_COIN_VANISH_REVEAL.ts and recoveryCuts.ts. -->

Template composition of the reveal after a coin vanish, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/expressive/expressiveCoinVanishReveal.ts#expressiveCoinVanishReveal`. The builder states three fixed phases from the authored seconds, a `custodyCarry` declaration that keeps the coin in the hand opposite the displaying side and a `handSequence` declaration that opens the authored digit shape and restores the entry angles. It decides no value beyond choosing the other side.

The builder's composition `packages/motions/src/internal/expressive/EXPRESSIVE_COIN_VANISH_REVEAL.ts#EXPRESSIVE_COIN_VANISH_REVEAL` is built once by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler computes the carried hold in `packages/motions/src/internal/custody/prepareCustodyCarry.ts#prepareCustodyCarry` and the digits in `packages/motions/src/internal/gesture-vocabulary/phrases/prepareHumanHandSequence.ts#prepareHumanHandSequence`.
