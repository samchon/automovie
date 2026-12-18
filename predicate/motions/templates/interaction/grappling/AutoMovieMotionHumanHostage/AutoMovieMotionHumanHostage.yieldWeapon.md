# packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

## @evidence ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.yieldWeapon #4a1d226 Read the template and playYieldWeapon in full. -->

Motion template. `yieldWeapon` returns a prepared-action result from `packages/motions/src/internal/hostage/playYieldWeapon.ts#playYieldWeapon`: phases that wait for the other actor's `gripped` and `taken` instants, a carried prop until release, a forearm twist of 70 degrees added with Pose (authored, from no study) and a relaxed hand. Its timing is read by the compiler from the partner's events.
