# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.receive

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.receive

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.receive #63576d1 Read the template and playHandover in full. -->

Motion template. `receive` returns a prepared-action result: the mirror role of the offer through `packages/motions/src/internal/partner-exchange/playHandover.ts#playHandover`, with a `custodyReceive` that brings a transferred prop to the carry place, and no reach at all when the outcome is `decline`. Nothing is solved in the template.
