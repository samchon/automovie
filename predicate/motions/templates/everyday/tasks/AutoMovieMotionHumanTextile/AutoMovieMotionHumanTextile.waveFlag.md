# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.waveFlag #cb771eb Opened the method, waveStaff.ts, AutoMovieMotionHumanCustody.ts, performLayered.ts and prepareHumanOperand.ts. -->

Motion template for waving a held flag staff. Paths are under `packages/motions/src/`. The method forwards to `internal/textile-actions/waveStaff.ts#waveStaff`, which states a `custodyMove` declaration with `primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.move` over the caller's three staff poses and phases of the caller's seconds, and runs `internal/layered-action/performLayered.ts#performLayered` on the composition of `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The staff path and the arm are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`; the cloth follows its hoist in the material simulation.
