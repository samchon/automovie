# packages/motions/src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors

## @evidence ../../../../../../packages/motions/src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/performance/play/AutoMovieMotionHumanPlay.ts#AutoMovieMotionHumanPlay.rockPaperScissors #a213ea5 Opened the method, playRockPaperScissors.ts, SIGNS.ts and PLAY_ROCK_PAPER_SCISSORS.ts. -->

Motion template for one round of rock-paper-scissors. Paths are under `packages/motions/src/`. The method forwards to `internal/play/playRockPaperScissors.ts#playRockPaperScissors`, which declares seven phases of the caller's beat and hold, an elbow pose, a three-count joint repeat and a digit sequence of the sign from `internal/play/SIGNS.ts#SIGNS`, and runs `internal/play/PLAY_ROCK_PAPER_SCISSORS.ts#PLAY_ROCK_PAPER_SCISSORS`, a composition requiring a standing or seated entry. The pumps and fingers are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
