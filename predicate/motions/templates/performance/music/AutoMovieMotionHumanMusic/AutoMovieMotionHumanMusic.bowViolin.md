# packages/motions/src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

## @evidence ../../../../../../packages/motions/src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/performance/music/AutoMovieMotionHumanMusic.ts#AutoMovieMotionHumanMusic.bowViolin #014398e Opened the method, bowViolinHuman.ts, declareHumanBowHair.ts, BOW_VIOLIN.ts and prepareHumanOperand.ts. -->

Motion template for one bow stroke. Paths are under `packages/motions/src/`. The method forwards to `internal/bowed-string-motion/bowViolinHuman.ts#bowViolinHuman`, which names the string site, states aimed, ready, contact and lift phases, the kept grip and `internal/bowed-string-motion/declareHumanBowHair.ts#declareHumanBowHair`, and runs `internal/bowed-string-motion/BOW_VIOLIN.ts#BOW_VIOLIN`. The template computes nothing. The `drawAcross` operation that draws the hair has no case in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, so the compiler refuses it today.
