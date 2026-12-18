# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handOver

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handOver

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handOver #511c47e Read the template and playHandover in full. -->

Motion template. `handOver` returns a prepared-action result: it names the giver role and passes the parameters to `packages/motions/src/internal/partner-exchange/playHandover.ts#playHandover`, which shares a `handover` meeting, declares approach, contact and release phases and a `custodyGive` with the outcome. Where the hands meet and how they get there is computed by the compiler.
