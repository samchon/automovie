# packages/motions/src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getIn

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getIn

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCar.ts#AutoMovieMotionHumanCar.getIn #87c216c Opened the method, CAR_ENTRY.ts, HUMAN_TRAVEL_CAR_CLEAR.ts, carEntry in AutoMovieMotionHumanBase.ts, declareCarEntry.ts and seatTarget.ts. -->

Motion template that enters a car seat leg first. Paths are under `packages/motions/src/`. It reads the entry's clock and sided operation from `primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.carEntry`, whose sides are declared by `internal/base/declareCarEntry.ts#declareCarEntry` with rest and handhold targets from `internal/base/seatTarget.ts#seatTarget`, adds a keep-clear of the crown under the door with the gap `internal/vehicle-transfers/HUMAN_TRAVEL_CAR_CLEAR.ts#HUMAN_TRAVEL_CAR_CLEAR`, and runs `internal/vehicle-transfers/CAR_ENTRY.ts#CAR_ENTRY`. Which leg leads, the reach and the clearance are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
