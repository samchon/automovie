# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.barSwing #f641263 Read the method, AutoMovieMotionHumanBase.swing, AutoMovieMotionHumanBase.measureSwing and timeHumanOperation. -->

Motion template for swings on a high bar. It declares one `AutoMovieMotionHumanBase.swing` with a draw, then a fixed draw phase and twice `count` phases whose length is `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.measureSwing`, which only names the swing operation and its events. The compiler times each half period under gravity (`timeHumanOperation`, swing case) and computes the body. Cuts into another bar swing are stated with `defineHumanCuts`.
