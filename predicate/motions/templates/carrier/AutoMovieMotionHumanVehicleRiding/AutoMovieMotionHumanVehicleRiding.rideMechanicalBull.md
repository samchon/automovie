# packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull #f2e8014 Read the template, CARRIED_RIDE, lazy compiler binding, human composition and ride and grip dispatch. -->

The motion template combines an astride ride with a grip on the handle at `handleHeld`. The caller sets both phase lengths and the hand. The grip leaves custody with the carrier. The template returns an `IAutoMovieResult` of `IAutoMovieMotionHumanPrepared` from `internal/vehicle-riding/CARRIED_RIDE.ts#CARRIED_RIDE`, whose composition places the grip group over the ride with `over: [0]`.

Under `packages/motions/src/`, `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` binds the occurrence to the plan from `primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.human` and `internal/motion-compiler/composition/compileHumanComposition.ts#compileHumanComposition`. The compiler’s `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` sends rider placement to `internal/base/baseRide.ts#baseRide` and hand fitting to `internal/grip/gripOn.ts#gripOn`.
