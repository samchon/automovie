# packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

## @evidence ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender

<!-- @evidenceReview ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.surrender #57a610a Opened the method and performLayered.ts. -->

Motion template that lays both open hands on the back of the head and holds them there. Paths are under `packages/motions/src/`. It declares raise and hold phases and one `primitives/human/authoring/reach/AutoMovieMotionHumanReach.ts#AutoMovieMotionHumanReach.arm` contact at the behind-head place per side, and runs `internal/layered-action/performLayered.ts#performLayered`. The arms are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
