# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive #bbc7bed Opened the method, playGroundDefense.ts and playLaunchedFall.ts. -->

Motion template for a goalkeeper's lateral dive. Paths are under `packages/motions/src/`. It returns `internal/ball-sport/playGroundDefense.ts#playGroundDefense`, which for this kind declares a push, a lateral layout flight and a slide on the bearing side under the authored friction through `internal/field-athletics/playLaunchedFall.ts#playLaunchedFall`. A sign picks the side.

The flight's duration, the landing and the slide's stop are computed by the compiler.
