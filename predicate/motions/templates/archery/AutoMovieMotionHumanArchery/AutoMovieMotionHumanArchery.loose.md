# packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

## @evidence ../../../../../packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose

<!-- @evidenceReview ../../../../../packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.loose #392e809 Opened the method, sideOn, sight, aimBow, keep, borne, sightLine.ts, sightTarget.ts and releaseWrist.ts. -->

Motion template that lets go of a drawn string. Paths are under `packages/motions/src/`. It declares aim, release and follow-through phases, the same side-on turn, look and bow arm along `internal/aimed-line/sightLine.ts#sightLine`, a follow-through hand place, the bow's carry, the arrow's `loose` along its own nock-to-tip line at the caller's speed, a drive of the bow string back to rest and a flat hand. It runs `internal/layered-action/performLayered.ts#performLayered`; the release and the arrow's departure are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
