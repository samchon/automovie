# packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.fingerspell

## @evidence ../../../../../../packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.fingerspell

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.fingerspell #379bad0 Opened expressiveFingerspell.ts, EXPRESSIVE_FINGERSPELL.ts and recoveryCuts.ts. -->

Template composition of a fingerspelled phrase; it returns `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/expressive/expressiveFingerspell.ts#expressiveFingerspell`. That builder lists one authored approach phase, one `IAutoMovieMotionHumanPhases.IPhase` per letter named `letter.N` with the letter's own duration and a final recovery phase, then one `handSequence` operand with an `IAutoMovieMotionHumanHand.ISequenceKey` per letter and an empty-digit key back to entry. Each number is a parameter or a list index.

It runs `packages/motions/src/internal/expressive/EXPRESSIVE_FINGERSPELL.ts#EXPRESSIVE_FINGERSPELL`, a composition built once by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The `handSequence` operation of the compiler, `packages/motions/src/internal/gesture-vocabulary/phrases/prepareHumanHandSequence.ts#prepareHumanHandSequence`, dispatched by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, computes the digit curves and refuses impossible poses.
