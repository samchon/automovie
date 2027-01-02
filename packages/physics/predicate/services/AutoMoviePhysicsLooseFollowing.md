# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`choose` forwards the caller's loose-part kind, simulation request and statements to `src/internal/loose-simulation/chooseMover.ts#chooseMover`. It returns whether the part follows by lag/pose or requires simulation, and why (`asked` or `stated`). Inputs are the kind of matter, an explicit simulation flag and statements that apply up to the requested time; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An explicit simulation flag and joint matter are decided before scanning statements; the first statement that only forces show ends the scan; no movement is read.
- Animation separation: Reviewed and applied. The decision is a pure classification of statements; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One part is classified independently with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No candidate pairs exist.
- Continuous clearance: Reviewed and inapplicable. No movement is read.
- Geometric refinement: Reviewed and inapplicable. No refinement rounds run.
- Approximation: Reviewed and inapplicable. The table decision is exact for the stated kind/flags.
- Total cost: Reviewed and applied. At most one lookup per supplied statement and constant result, O(n) for n statements, with no allocation beyond result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The decision table is a constant; no state is retained and no cache exists. Editing statements or restoring them reproduces fresh decisions.

- satisfied: true

# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`follow` forwards the caller's bodies, led movement, holds/contacts, laws, gravity, tolerance, interval, start and changes to `src/internal/loose-simulation/followLoose.ts#followLoose`, with an optional work observer. It returns simulated loose parts and resolved pieces/loads/events/end states in the same shape as loose simulation, but only for parts that can follow their carriers with pendulum lag. Physics owns lag/contact behavior; all data is caller-supplied and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Ready/settled spans reuse two endpoint samples without stepping; parts with no hold follow the root directly; only moving/lagged points and solids near them are evaluated; joints are omitted with a finding; work charges integration, retries, contact searches and scratch.
- Animation separation: Reviewed and applied to the explicitly requested non-animation follow calculation. The operation advances lagging loose points from caller-supplied carrier curves and forces; it does not generate, repair or validate authored animation, overrides no authored pose, and mutates no supplied curve, timing or attachment on success or failure.
- Relative-frame coupling: Reviewed and applied. Carrier frames are read from supplied carrier curves, never re-simulated; points follow from their hold outward and no part acts on another. Each loose part is one group with its carrier as a prescribed boundary; independent parts share no reaction group.
- Clearance pruning: Reviewed and applied. Only points with solids that can obstruct them are paired; `findInroad` excludes a pair whose balls lie farther apart than both can travel in the frame, and without pairs no solid is read. No winding scan is run beyond the supplied solid query.
- Continuous clearance: Reviewed and applied. `findInroad` bounds each point's distance to its solids over the whole frame from outward speed/acceleration bounds and subdivides undecided intervals; a point crossing a solid ends the frame at first touch and keeps its side. Open intervals beyond the reading/subdivision cap (64 readings per frame, 8 ends) are reported as `undecided`. Between-point surfaces (cord/sheet interiors) are not checked, as stated.
- Geometric refinement: Reviewed and applied. Points are pushed out once by the shortest side or returning side and residual depth is returned; no global system iteration runs. A step whose lag bound misses tolerance is retried at shorter parts up to 64 subdivisions; unresolvable bound steps are reported `undecided`, not accepted as tolerance-meeting.
- Approximation: Reviewed and applied. `prepareLagBound` bounds fourth-order departure of point motion from the known carrier/pull curves; `boundLagPoint` adds stiffness loss and cubic storage error; `boundLagWay` bounds distance constraints. Each accepted frame bounds accumulated error in `carryLagError`; where the bound exceeds tolerance or is unknown (waves, surface crossing, rest-shape change, knot, moving frame), an `undecided` warning states the second and metres.
- Total cost: Reviewed and applied. On a smooth piece a step uses 7 readings with first handed on, versus 12 for three independent fits; carrier/pull rates are read once per part per step; bound refinement shares step parts. Prepared carrier readers, curves and bounds are request-scoped and observer `work` counts operations and scratch reservations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`followLoose` prepares carriers, chains, laws and bounds once per request before stepping; rest shapes/chains/laws do not change within it. Each result hands off exactly one state (next lag or piece cubic), rejected step readings are discarded, and error rows release before fitting with `finally`; no state survives the request, so edit/undo is fresh, and no global cache exists.

- satisfied: true
