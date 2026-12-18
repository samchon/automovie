# packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

## @evidence ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram

<!-- @evidenceReview ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.ram #b4ae527 Opened the method, bore, operate, prepareHumanOperation.ts, prepareHumanInsertion.ts and OPERATE.ts. -->

Motion template that rams the charge home. Paths are under `packages/motions/src/`. It states an `insert` of the rammer end into the muzzle with withdrawal and forwards to `primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate`, whose insertion is declared by `internal/affordance/prepareHumanInsertion.ts#prepareHumanInsertion` and run as `internal/affordance/OPERATE.ts#OPERATE`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
