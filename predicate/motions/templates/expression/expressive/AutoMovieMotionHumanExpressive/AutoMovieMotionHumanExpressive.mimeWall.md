# packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.mimeWall

## @evidence ../../../../../../packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.mimeWall

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.mimeWall #aab9d77 Opened expressiveMimeWall.ts, EXPRESSIVE_MIME_WALL.ts and recoveryCuts.ts. -->

Template composition of a palm on an imaginary wall, returning `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>` from `packages/motions/src/internal/expressive/expressiveMimeWall.ts#expressiveMimeWall`. The builder states three fixed phases from the caller's approach, hold and recover seconds and one `reachArm` declaration whose stage reaches the authored wall frame with a flat palm, a slab freedom normal to the wall and a return to the entry goal. The only literal numbers are that unit normal.

The composition `packages/motions/src/internal/expressive/EXPRESSIVE_MIME_WALL.ts#EXPRESSIVE_MIME_WALL` is built once by `packages/motions/src/internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The arm fit, contact and refusal of an occupied or unreachable wall point are computed by the compiler's `reachArm` service, `packages/motions/src/internal/reach/reachArm.ts#reachArm`.
