# packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderPat

## @evidence ../../../../../../packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderPat

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderPat #188544e Read the template, its helper and its preset in full. -->

Motion template. `shoulderPat` returns a prepared-action result from `packages/motions/src/internal/coupled-choreography/humanSocialShoulderPat.ts#humanSocialShoulderPat`, which spreads `packages/motions/src/internal/coupled-choreography/presets/HUMAN_TOUCH_SOCIAL_SHOULDER_PAT.ts#HUMAN_TOUCH_SOCIAL_SHOULDER_PAT` (two palm pats) into `packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch`. The caller names the shoulder; the compiler computes the pats.
