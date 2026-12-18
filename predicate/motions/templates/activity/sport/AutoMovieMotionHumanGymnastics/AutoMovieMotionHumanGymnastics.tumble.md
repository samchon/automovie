# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.tumble

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.tumble

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.tumble #9b01bf8 Read the method, AutoMovieMotionHumanFoot.entryContact and defineHumanCuts. -->

Motion template for cartwheels, round-offs and handsprings. From the authored beats it lays out fixed phases, chooses lead and trailing limbs by kind, and declares one `AutoMovieMotionHumanBase.support` whose windows move the bearing from the feet (`AutoMovieMotionHumanFoot.entryContact`) through each palm to the landing frames, with flights for the vault and for the two-foot landings. Keys are the caller's postures. `defineHumanCuts` admits stand and walk from `relax`, and `performLayered` composes it; the compiler computes rotation and flight. This template shares no code with the unserved `tumble` operand.
