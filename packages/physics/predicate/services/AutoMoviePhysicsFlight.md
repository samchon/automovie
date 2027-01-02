# src/services/AutoMoviePhysicsFlight.ts#AutoMoviePhysicsFlight.fly

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`fly` forwards the caller's body, gravity, tolerance, interval, start state, wishes, outside influences, solids and optional work observer to `src/internal/free-flight/flyBody.ts#flyBody`. It returns the resolved pieces, stretches of constant motion law, ordered touches, exits, parted ties, start velocities, chosen initial unknowns and optional stopped touch; findings describe misses, assumed values and unresolved estimates. Physics owns the free-body flight law and contact/limit handling; all motion wishes, shapes, solids and force readers are supplied by the caller. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A flight under weight alone reads its height by closed form; a known launch under an even force or no force uses one parabola and avoids stepping. Solids without response/resistance skip gap reads, a free body without force uses analytical arcs, and each wish/shape array is visited only for its declared knots.
- Animation separation: Reviewed and applied to the explicitly requested non-animation free-flight calculation. The operation computes a requested trajectory from caller-supplied chain/forces; it does not start a simulation to generate, repair or validate authored animation, overrides no authored pose, and does not mutate supplied curves, timings or attachments on success or failure (a failed wish yields a finding with the closest valid flight).
- Relative-frame coupling: Reviewed and applied. One body moves against solids whose movement is caller-supplied; there is one group of one body and each solid is a prescribed relative-frame boundary, not a re-simulated carrier. Internal links move rigidly with the root according to supplied shape records.
- Clearance pruning: Reviewed and applied. Outward-rounded parabola boxes skip distant static solids; moving/unbounded solids go to contact search; sweep boxes and ball bounds prune candidates before narrowphase, and only pairs near the flight path are checked. No winding search is performed outside the supplied solid reader.
- Continuous clearance: Reviewed and applied. `findMeeting` excludes contact using outward-rounded relative speeds and certified endpoint gaps, and `findLimitPassing` searches tie/limit parts over cubic flight pieces. A solid jump ends the bound; unresolved intervals or steps are reported as undecided warnings, never as certified clear.
- Geometric refinement: Reviewed and applied. Aiming takes at most 16 flights and reports each missed wish; after 1,000 touches the flight ends with an `undecided` error. Step lengths are halved where a surface/solid step leaves the tolerance, and steps stop with an explicit error when a shortest step still changes too much or cannot prove absence of ridges/slots; budget exhaustion is reported, not hidden.
- Approximation: Reviewed and applied with stated fallbacks. `cutWay` chooses spline subdivisions from shape knots, angular motion and requested tolerance; change-force steps use error estimates and re-aim with shorter steps up to a bound, otherwise emit `undecided` warnings. A force with a kink or unknown rate moves into the remainder; curvature/hold bounds are stated for convex surfaces and flat faces, and unbounded cases are reported rather than assumed.
- Total cost: Reviewed and applied. Without outside forces or solids a known launch costs one analytical arc plus O(shape knots); a changing-force or solid-contacting walk costs per picture, touch and active solid, with `work` charging fresh integration/gap/solver steps. Sweep and limit searches share endpoint poses and skip solids by outward boxes; supplies max-touch/step budgets bound worst-case work.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call owns all flight scratch, sweep hierarchies and contact state, and returns resolved pieces plus findings; no state is retained between calls. Inside a call, prepared body/shape/solid data and scratch arrays are reused across steps, sweeps and re-aims, and `work` observes fresh allocations without changing answers. The same request is deterministic; edits produce fresh preparation and no global cache exists.

- satisfied: true
