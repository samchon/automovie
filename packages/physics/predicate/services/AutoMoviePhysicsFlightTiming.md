# src/services/AutoMoviePhysicsFlightTiming.ts#AutoMoviePhysicsFlightTiming.time

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`time` forwards body, gravity, start state, wishes, outside force reader, tolerance and `begins` to `src/internal/free-flight/timeFlight.ts#timeFlight`. It returns the least, greatest and preferred seconds of a flight meeting the wishes, with findings for misses, assumptions and undecided estimates. Inputs are all supplied by the caller; Physics owns the timing bounds over the supplied flight law, and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A height fixes duration by formula under constant weight; a speed bound gives an interval from closed-form inequalities; an explicit target second is reused directly. Only applied forces or a speed beside state-dependent forces trigger actual flight evaluation.
- Animation separation: Reviewed and applied to the explicitly requested non-animation flight-time bound. The operation computes timing intervals from caller wishes/forces, not from authored animation curves; it overrides no pose and mutates no supplied curve, timing or attachment on success or failure (a failed wish yields findings beside the nearest valid time).
- Relative-frame coupling: Reviewed and applied. One body is bounded against supplied target curves and force fields; there is one group of one body and any moving target is read from its supplied curve without re-simulating a carrier.
- Clearance pruning: Reviewed and inapplicable to timed solids (this operation has no solid list); only target/force curve segments within the time range are read, and analytic intervals are excluded without sampling.
- Continuous clearance: Reviewed and applied to arrival intervals. `boundPass` excludes earlier or later target-contact intervals using distance from the chord minus drift and sag, endpoint projection checks and bend bounds; `boundReturn` bounds each interval of a kept flight against `tolerance.time`. Uncertain intervals remain undecided.
- Geometric refinement: Reviewed and applied. Closed forms determine time where possible; state-dependent forces use bounded-step flight iterations, with shorter-step refinement when error exceeds a tenth of tolerance and a hard limit of sixteen tries before an error finding. Exhausted estimates or unresolved bounds return `undecided` warnings, not proof.
- Approximation: Reviewed and applied with conservative bounds. Under changing forces, drift is estimated by comparing two step lengths and an independent bound is used when the estimator fits the proof allocation; only within half tolerance is it accepted as proved. Forces with no rate/curvature bound move into the remainder; kinks or unresolved curvature yield `undecided`, and formula paths are exact up to rounding.
- Total cost: Reviewed and applied. A stated second or a height without changing force costs O(wishes + shape entries) formula work. An open place or height with changing force costs at most two aims, two drift measurements and bounded-step flights; no solid collision search is performed, and each wish curve is read only at needed knots.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call owns its flight reader, scratch and interval state and returns results immediately; no timing bound is cached between calls. Within the call, force/target curve evaluations reuse prepared readers from the supplied arguments, and an edit produces a fresh call and findings. No global cache exists.

- satisfied: true
