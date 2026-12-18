# packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.unbalance

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.unbalance

Motion primitive. It declares a pull with no stated force (`exertForce` without `force`), which asks the compiler to find the smallest force that breaks the partner's base at the window's end. The function finds nothing itself. As the operation has no service in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, it is refused for now.
