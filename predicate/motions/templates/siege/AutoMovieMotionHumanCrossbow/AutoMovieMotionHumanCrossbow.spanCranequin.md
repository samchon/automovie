# packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

<!-- @evidenceReview ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin #4062c66 Opened the method, steady, opposite and performLayered.ts. -->

Motion template that spans a crossbow by turning its crank. Paths are under `packages/motions/src/`. It declares approach, wind (the longer of 0.4 s and the angle paced at 0.7 s a turn) and spanned phases, a turning `gripDrive` on the crank and the other hand's keep or grip on the fore end, and runs `internal/layered-action/performLayered.ts#performLayered`. The paced length and the crank motion are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
