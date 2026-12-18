# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.ballSport #7df8141 Opened the method, playBallSport.ts, playCourtBall.ts and playTeamSkill.ts. -->

Motion template for a team ball skill chosen by kind. Paths are under `packages/motions/src/`. It returns `internal/ball-sport/playBallSport.ts#playBallSport`, which only dispatches: `chestPass` to `templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.chestPass`, the releases to `internal/ball-sport/playCourtBall.ts#playCourtBall` (palm places in arm lengths and ball radii), the contest to `internal/court-basketball/playHighHandContest.ts#playHighHandContest`, the volleyball strokes to `internal/racket-stroke/playCourtStroke.ts#playCourtStroke` and the rest to `internal/ball-sport/playTeamSkill.ts#playTeamSkill`.

The places are declared in the body's measures; the arm paths, releases and flights are computed by the compiler.
