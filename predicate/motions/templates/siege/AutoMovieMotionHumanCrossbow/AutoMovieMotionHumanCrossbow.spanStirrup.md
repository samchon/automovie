# packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

## @evidence ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

<!-- @evidenceReview ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup #615f796 Opened the method, STRING_TRAVEL, arm, opposite and performLayered.ts. -->

Motion template that spans a crossbow with a foot in its stirrup. Paths are under `packages/motions/src/`. It declares approach, draw and spanned phases, a foot plant from `primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant` on the stirrup, a lean from `primitives/human/authoring/pose/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.lean` and a sliding `gripDrive` of the string by the caller's travel or the published draw length, and runs `internal/layered-action/performLayered.ts#performLayered`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
