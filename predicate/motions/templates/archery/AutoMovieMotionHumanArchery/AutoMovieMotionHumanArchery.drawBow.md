# packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

## @evidence ../../../../../packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow

<!-- @evidenceReview ../../../../../packages/motions/src/templates/archery/AutoMovieMotionHumanArchery.ts#AutoMovieMotionHumanArchery.drawBow #ff16de2 Opened the method, sideOn, sight, aimBow, keep, borne, sightLine.ts, sightTarget.ts and releaseWrist.ts. -->

Motion template that raises a held bow to the line of aim and draws the string. Paths are under `packages/motions/src/`. It declares raise, draw and hold phases, a side-on trunk turn and head look aimed along `internal/aimed-line/sightLine.ts#sightLine` with the point of `internal/aimed-line/sightTarget.ts#sightTarget`, the bow arm held on that line, the bow's carry, a sliding `gripDrive` of the string to an anchor beside the face in `internal/throwing/releaseWrist.ts#armLengths`, and a curled drawing hand. It runs `internal/layered-action/performLayered.ts#performLayered`; the turn, gaze and draw are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
