# packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

## @evidence ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw

<!-- @evidenceReview ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.draw #4df3b82 Opened the method, HUMAN_FIREARM_DRAW.ts, pickUp in AutoMovieMotionHumanHandling.ts, prepareHumanPickUp.ts and PICK_UP.ts. -->

Motion template that draws the holstered handgun. Paths are under `packages/motions/src/`. It overlays the preset `internal/staged-motion/prop-poses/presets/HUMAN_FIREARM_DRAW.ts#HUMAN_FIREARM_DRAW` on the caller's parameters and forwards to `templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp`, which declares the reach, grip and lift through `internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp` and `internal/pickup/PICK_UP.ts#PICK_UP`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
