# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.forehand

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.forehand

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.forehand #4edc2c8 Opened the method, playForehand.ts and ballLine.ts. -->

Motion template for a one-handed tennis forehand on a live ball. Paths are under `packages/motions/src/`. It returns `internal/ball-sport/playForehand.ts#playForehand`, which declares a carry of the racket, a weapon strike through the ball on the line from `internal/ball-sport/ballLine.ts#ballLine` and the launch from `#sendBall`. The backswing is the authored contact second less the measured forward swing, the action's own timing.

The face's path, its speed at contact and the ball's flight are computed by the compiler.
