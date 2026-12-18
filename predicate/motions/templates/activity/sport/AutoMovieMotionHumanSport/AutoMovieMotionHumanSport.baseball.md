# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.baseball #aa6fe5e Opened the method, playImplementAddress.ts and playBaseballPosition.ts. -->

Motion template for a baseball fielding or batting position. Paths are under `packages/motions/src/`. It dispatches `battingStance` to `internal/racket-stroke/playImplementAddress.ts#playImplementAddress` and the crouch and ground-ball positions to `internal/baseball/playBaseballPosition.ts#playBaseballPosition`, which declares a stance, a trunk crouch, the glove and throwing-hand places and, with a grounder, the gloved take.

The leg and trunk solve and the meeting of the rolling ball are computed by the compiler.
