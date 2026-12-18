# packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

## @evidence ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.disarm #0df45a9 Read the template and playDisarm in full. -->

Motion template for a staged prop transfer. `disarm` returns a prepared-action result from `packages/motions/src/internal/hostage/playDisarm.ts#playDisarm`, which declares reach, grip and take phases, two Grip operands on the armed wrist and on the forearm or slide site, and one Custody transfer. The 0.5 s lever and 0.4 s take are authored defaults; the compiler solves every contact and hand path.
