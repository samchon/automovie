# packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.leanInto

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanBalance.ts#AutoMovieMotionHumanBalance.leanInto

Motion primitive. It declares leaning against a sustained force as a `balanceLeanInto` part that carries the force, what leans and the window. No moment is balanced here; `packages/motions/src/internal/motion-compiler/physics/prepareBalanceLeanInto.ts#prepareBalanceLeanInto` computes the lean from the force and the body's masses.
