# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.manoeuvre

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.manoeuvre

Motion primitive for a change of formation. It returns one `IAutoMovieMotionHumanManoeuvre.IPart` per member from `packages/motions/src/internal/group/groupManoeuvre.ts#groupManoeuvre`, which reads a named drill rule, the drill's step interval, wheel paces and room, and states a `reforming` movement with `packages/motions/src/internal/group/declareGroupFrames.ts#declareGroupFrames` over members listed by `packages/motions/src/internal/group/declareGroupWalker.ts#declareGroupWalker`. The function assigns no slot and computes no path. The member frames name a group spacing that no compiler operation reads today, so members cannot yet be moved by them.
