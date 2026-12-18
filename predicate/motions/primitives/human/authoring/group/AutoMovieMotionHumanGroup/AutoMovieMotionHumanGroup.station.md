# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.station

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.station

Motion primitive naming a member's place in a formation. It returns `IAutoMovieResult<IAutoMovieMotionHumanFormation.IStation, IAutoMovieMotionError, null>` from `packages/motions/src/internal/group/groupStation.ts#groupStation`, which picks the given formation or the group's, states the slot and end and declares a drill-dependent drift range as data. It refuses a group without a formation. No slot position is computed; the walker's steps toward the moving place are fitted by the compiler.
