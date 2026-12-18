# packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

## @evidence ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.scramble #1ed245e Read the method, HUMAN_SUPPORT_SCRAMBLE and createScramble. -->

Motion template. It puts the six stored stances of `HUMAN_SUPPORT_SCRAMBLE` (palms, right knee, left foot, hands released, stand) into the author's context and calls `performStances`. The stance list is built once by `createScramble` from contact rows with fixed insets and durations; no pose is solved here.
