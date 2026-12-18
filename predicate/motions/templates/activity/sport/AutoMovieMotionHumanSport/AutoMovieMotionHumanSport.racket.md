# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.racket

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.racket

Motion template for a racket stroke, a sporting address or a split step. Paths are under `packages/motions/src/`. It only dispatches on the parameters: an address to `internal/racket-stroke/playImplementAddress.ts#playImplementAddress`, `splitStep` to `internal/racket-stroke/playSplitStep.ts#playSplitStep` and every stroke to `internal/racket-stroke/playCourtStroke.ts#playCourtStroke`, whose stroke table states footwork, flight, trunk turns and arm places in shares of stature, with its offsets taken between the table's own constants.

Footfalls, the flight's height, the trunk and the arms are computed by the compiler.
