# packages/motions/src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

## @evidence ../../../../../../packages/motions/src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.conduct #7178989 Opened the method, conductHuman.ts, declareHumanBeatFigure.ts and CONDUCT.ts. -->

Motion template for conducting with a held baton. Paths are under `packages/motions/src/`. The method forwards to `internal/conducting/conductHuman.ts#conductHuman`, which reads the meter's ictus table, states the baton's rebound figure and beat phases with `internal/conducting/declareHumanBeatFigure.ts#declareHumanBeatFigure`, the kept grip as a `custodyCarry`, and runs the constant composition `internal/conducting/CONDUCT.ts#CONDUCT` built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. Mapping beat names and mirroring the table for the other hand are declaration arithmetic; beat times and the arm are computed by the compiler's phase clock and `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
