# packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.couple

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.couple

Motion primitive. It declares one role of a person borne by others as an `IAutoMovieMotionHumanPartBearPerson` holding the role, performers, keys, extra load and window. It calls nothing. The compiler has no service for `bearPerson`: `prepareHumanOperand` refuses it in its default branch, so the role does not move anyone until that service exists.
