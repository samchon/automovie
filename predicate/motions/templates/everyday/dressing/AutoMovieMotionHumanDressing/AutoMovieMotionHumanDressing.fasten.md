# packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.fasten

## @evidence ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.fasten

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/dressing/AutoMovieMotionHumanDressing.ts#AutoMovieMotionHumanDressing.fasten #66defda Opened the method, prepareFastenAction.ts, FASTEN.ts, prepareBuiltinMotion.ts, AutoMovieMotionCompiler.ts, prepareHumanOperand.ts and measurePhaseLength.ts. -->

Motion template for one button or zip. It returns `IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null>`. Paths below are under `packages/motions/src/`.

- `internal/fastening/prepareFastenAction.ts#prepareFastenAction` (builds declarations): the phases and one `handFasten` operand from the parameters.
- `internal/fastening/FASTEN.ts#FASTEN` (data composition), made by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` and `primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` (motion compiler).

Computation belongs to the motion compiler: `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` runs `internal/prepared-tracks/prepareHumanHandFasten.ts#prepareHumanHandFasten` for the pinch and slider, and `internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` times the `aimed` and `transport` phases.
