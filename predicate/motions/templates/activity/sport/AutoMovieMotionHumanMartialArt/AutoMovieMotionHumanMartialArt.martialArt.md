# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanMartialArt.ts#AutoMovieMotionHumanMartialArt.martialArt

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanMartialArt.ts#AutoMovieMotionHumanMartialArt.martialArt

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanMartialArt.ts#AutoMovieMotionHumanMartialArt.martialArt #d3a1341 Opened the method, playMartialArt.ts, holdForm.ts and stepStance.ts. -->

Motion template for a solo martial-art form. Paths are under `packages/motions/src/`. It returns `internal/martial-forms/playMartialArt.ts#playMartialArt`, which holds the forms' places and phrase data and declares them through `internal/martial-forms/holdForm.ts#holdForm` (a hand place in shares of the arm, measured from the shoulder) and `internal/martial-forms/stepStance.ts#stepStance` (a footwork declaration), plus the trunk and arm primitives, composed by `internal/layered-action/performLayered.ts#performLayered`.

The stance, the punch paths and the weight shifts are computed by the compiler; nothing here reads the body.
