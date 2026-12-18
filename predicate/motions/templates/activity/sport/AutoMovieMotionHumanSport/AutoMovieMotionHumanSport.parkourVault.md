# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.parkourVault #ed276a7 Opened the method. -->

Motion template for a step vault over a low obstacle. Paths are under `packages/motions/src/`. It takes the vault's declared operation and clock from `primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing.ts#AutoMovieMotionHumanCrossing.prepareVault`, whose phase lengths name the operation's own instants, and calls `internal/layered-action/performLayered.ts#performLayered` with the standing exit as the decisive event.

The supported crossing and every duration between its instants are computed by the compiler's support service; the template computes nothing.
