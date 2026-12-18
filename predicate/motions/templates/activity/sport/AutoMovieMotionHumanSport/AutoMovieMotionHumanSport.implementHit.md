# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit #9600ddc Opened the method and playImplementHit.ts. -->

Motion template for a two-handed club or bat stroke through a real ball. Paths are under `packages/motions/src/`. It returns `internal/racket-stroke/playImplementHit.ts#playImplementHit`, which declares the supporting grip, a carry to the working surface, the weapon strike with its speed and follow distance, the authored trunk lean and turns, and the ball's launch. The one arithmetic is the action's own timing, `recovery - finishAfter`, on authored seconds.

The implement's path, the arms and the contact are computed by the compiler.
