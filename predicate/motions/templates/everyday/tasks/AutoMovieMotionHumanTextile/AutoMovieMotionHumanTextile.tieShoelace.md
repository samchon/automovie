# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.tieShoelace

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.tieShoelace

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.tieShoelace #a85aa89 Opened the method, handleTextile.ts, performLayered.ts, AutoMovieMotionHumanGrip.ts and prepareHumanOperand.ts. -->

Motion template for crossing, threading and tightening a shoelace. Paths are under `packages/motions/src/`. The method lists the `crossed`, `threaded` and `cinched` arrivals from the caller's strokes, with `cinched` decisive, for `internal/textile-actions/handleTextile.ts#handleTextile`. Each hand's grip is declared with `primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on` and performed through `internal/layered-action/performLayered.ts#performLayered` over the composition of `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler computes the hands in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`; the lace's self-contact belongs to the material simulation and is not computed here.
