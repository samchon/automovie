# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.compare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`compare` forwards two lists of named time instants to `src/internal/loose-simulation/compareInstants.ts#compareInstants`. It pairs occurrences of the same name in time order using the shared `SAME_INSTANT` = 1e-9 s threshold and returns ordered differences with one missing side or both seconds when they differ. Inputs are only the two instant lists; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Instants are grouped by name in one pass per input; only names with differing occurrence counts or seconds produce differences, and equal lists yield an empty result.
- Animation separation: Reviewed and applied. Comparison reads supplied timestamps; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Two independent event timelines are compared with no physical coupling or carrier replay.
- Clearance pruning: Reviewed and inapplicable. No spatial pairs or queries exist.
- Continuous clearance: Reviewed and inapplicable. The operation compares discrete event seconds, not swept clearance.
- Geometric refinement: Reviewed and inapplicable. Deterministic grouping and pairwise scan with zero solver rounds.
- Approximation: Reviewed and applied to timestamp equality: two instants within `SAME_INSTANT` are treated as one, otherwise their second values are reported; no other rounding is introduced.
- Total cost: Reviewed and applied. O(N log N) grouping/sorting plus O(N) matching for N instants, allocating result records only for actual differences; comparing every pair of matching occurrences would take quadratic time.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Input lists are not mutated; grouping arrays belong to one call and are discarded on return. No state outlives the call and no cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.simulate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`simulate` forwards the caller's bodies, led bodies, holds, supports, strands, contacts, changes, locks, drives, laws, gravity, tolerance, interval, start and operation budget to `src/internal/loose-simulation/simulateLoose.ts#simulateLoose` and returns simulated loose states, resolved pieces, loads, pushed led bodies, events, end states, max overlap depth, step size, assumed contacts, undamped parts and findings. Inputs are all caller-supplied; Physics owns the general stepped mechanics for loose cords, sheets, volumes, free rigid bodies and loose joints. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Simulation returns immediately with zero stepping when there are no matters and no whole rigid bodies, skips resting/riding/flying frames, halts deterministically when `most` operations are exhausted (reporting `undecided`), omits non-interacting rows after proven independence, and skips wave/surface reads where bed/outline exclude them. Settling supports uses input-derived bounds and direct checks.
- Animation separation: Reviewed and applied to the explicitly requested non-animation loose-step solver. It computes stepped states only at compile/request time for caller-supplied mechanics and never runs during authored animation playback; it overrides no authored pose and mutates no supplied curve, timing or attachment on success or failure. Roles of other bodies/supports are supplied as fixed/led inputs rather than re-simulated.
- Relative-frame coupling: Reviewed and applied. The solver couples only matter connected by contacts, holds, strands, joints or prescribed supports. Independent components are separated by `AutoMoviePhysicsLooseGrouping.group` and solved as distinct groups; within a group, symbolic elimination (`prepareSpan`) couples nodes; led bodies follow supplied motion and receive loads without being pushed back. Group counts and sizes equal connected components of the supplied coupling graph; no carrier trajectory is re-simulated.
- Clearance pruning: Reviewed and applied. Pair lists use broadphase box trees fitted to posed solids/matters, prune by lower clearance/travel bounds before narrowphase, omit passing zero-resistance/fixed-point pairs, and reuse kept pair lists (`refreshWatch`, `bindMatters`) while drift remains within slack. Meshes use point/triangle candidate pruning and facet/vertex checks; winding is used only where the supplied solid triangle query requires containment. No unrequested collision checks run for unrelated pairs.
- Continuous clearance: Reviewed and applied. Sub-stepped swept collision checks (`sweepMeshes`, `findStrike`, `findLapCrossing`) and `fitReach` detect fast crossings between frame endpoints; limit roots/cubic crossing searches prove or leave undecided passages within a step. Outward bounds cover both surfaces' motion and acceleration sag; a missing bound, exhausted subdivision or unresolved crossing produces an `undecided` finding rather than clear. Initial speeds/contacts and candidate passage depth are checked conservatively.
- Geometric refinement: Reviewed and applied. Step splitting repeats at crossings/contact law changes with a deterministic operation budget; cubic crossing subdivision uses blossom/direction boxes and stops when a positive lower bound proves separation or budget/representability ends, reporting undecided. Coupled Newton/contact rounds have bounded counts (including the documented ten-round contact limit) and unresolved residuals/depth exceedance yield findings or undecided states, never silent tolerance relaxation.
- Approximation: Reviewed and applied with explicit bounds and fallbacks. Trajectory storage fits Hermite/cubic pieces with bounded conversion and fitting error; failed joins split down to original samples and report undecided if tolerance share cannot be met. Continuous-force frames carry drift/contact-energy/reaction bounds; missing bounds or ambiguous state handoff produce `undecided` warnings. Contact friction/restitution/mass/fabric values unstated are assumed with warnings; fitting bounds cover position and attitude controls and preserve full continuation.
- Total cost: Reviewed and applied. Request-scoped preparation (topologies, rules, elimination orders, box trees, shared spans, symbolic layouts) is built once before stepping and shared across spans/steps where valid; resting/riding frames and unchanged spans skip computation; deterministic `most` budget bounds total operations. Stored state arrays are limited to accepted steps and released with the request; `work` counts pair probes/integration/temp storage separately.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`simulateLoose` prepares search trees, symbolic elimination orders, contact rules and span data once per request and reuses them across spans/steps within that request; caches are keyed by identity/content and cleared or rebuilt on changed cuts/shapes/couplings. Resumed requests receive packed `IState` memory by value, so continuation reproduces a continuous run without globals; invalid memory rejects history and uses fresh states. All mutable collision/clearance state is request-scoped, no state survives after return, and no global cache exists.

- satisfied: true
