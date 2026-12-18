# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.prepareResult

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.prepareResult

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring.ts#AutoMovieMotionHumanAuthoring.prepareResult #5e27d72 Opened both overloads, compileHumanComposition.ts, lowerMotionProgram.ts, toHumanMotionError.ts and prepareHumanAuthoringResult.ts. -->

Motion primitive that hands a declared composition or prepared parts to the motion compiler. It only chooses the branch by the `type` key and returns `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`; it computes no value.

A composition goes to `packages/motions/src/internal/motion-compiler/composition/compileHumanComposition.ts#compileHumanComposition`, which belongs to the motion compiler. It wraps the composition in a one-command program, lowers it through `packages/motions/src/internal/motion-compiler/lowerMotionProgram.ts#lowerMotionProgram` and returns the lowered block's `prepare`; a failed lowering is turned into findings by `packages/motions/src/internal/human-refusal-diagnostics/toHumanMotionError.ts#toHumanMotionError`.

Already prepared parts (`IAutoMovieMotionHumanAuthoring.IPrepareResult`) go to `packages/motions/src/internal/part-composition/prepareHumanAuthoringResult.ts#prepareHumanAuthoringResult`, the compiler preparation kernel that keeps the prefix before a failed part, gathers findings and joins the parts. Clock, base, ordering, admission and joining are all computed in these compiler services.
