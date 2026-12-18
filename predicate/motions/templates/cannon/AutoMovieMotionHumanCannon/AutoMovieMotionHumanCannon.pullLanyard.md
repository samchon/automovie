# packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard

## @evidence ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard

<!-- @evidenceReview ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.pullLanyard #e0645de Opened the method, CANNON_FRICTION_PRIMER_WIRE_TRAVEL.ts, operate, prepareHumanOperation.ts and declareHumanMechanism.ts. -->

Motion template that draws the lanyard toggle to fire. Paths are under `packages/motions/src/`. It states a `slider` on the lanyard with the caller's travel or `internal/cannon-drill/CANNON_FRICTION_PRIMER_WIRE_TRAVEL.ts#CANNON_FRICTION_PRIMER_WIRE_TRAVEL` and forwards to `primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate`, declared by `internal/affordance/prepareHumanOperation.ts#prepareHumanOperation` with `internal/affordance/declareHumanMechanism.ts#declareHumanMechanism`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
