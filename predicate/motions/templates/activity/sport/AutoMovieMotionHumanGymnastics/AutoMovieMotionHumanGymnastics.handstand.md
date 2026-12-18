# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.handstand

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.handstand

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.ts#AutoMovieMotionHumanGymnastics.handstand #ae8cc00 Read the method, its constant postures, STOOD_POSTURE and AutoMovieMotionHumanFoot.entryContact. -->

Motion template for a kick up to a handstand. Five phases take configurable defaults and the authored hold. An `AutoMovieMotionHumanBase.support` passes the bearing from the entry feet (`packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.entryContact`) to both palms and back, keyed through the folded, inverted and stood postures. It is composed by `performLayered` and yields the head to overlays; the compiler computes balance over the hands.
