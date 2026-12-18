# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.kickBall #5357563 Opened the method, playKickBall.ts and ballLine.ts. -->

Motion template for a standing instep kick. Paths are under `packages/motions/src/`. It returns `internal/ball-sport/playKickBall.ts#playKickBall`, which declares the leg's strike through the ball's back using `internal/ball-sport/ballLine.ts#ballLine`, `#ballBack` and `#sendBall`: a level frame at the ball toward the target, one radius behind the centre, and a launch only when a speed is authored.

The ball's centre, the line's direction and the leg's path are computed by the compiler's frame and strike services.
