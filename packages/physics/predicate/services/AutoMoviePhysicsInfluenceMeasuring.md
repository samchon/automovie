# src/services/AutoMoviePhysicsInfluenceMeasuring.ts#AutoMoviePhysicsInfluenceMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` forwards the caller's bodies, known root movements, acting laws, gravity, interval and force tolerance to `src/internal/influence/measureInfluence.ts#measureInfluence`. It returns force/moment curves per statement and link, ordered pushes, parted ties, fluid entries, assumed published numbers and body buoyancy volumes/densities, with findings for misses and undecided estimates. The caller supplies body geometry, motions, laws and tolerance; Physics owns law evaluation along the known movement. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only laws reaching each body/link and active on the interval are prepared; pushes are recorded at stated seconds; ties/fluids read only active intervals, and `work` observes gesture work. Where root motion is given, no free-flight solve is performed except repeated measurement of laws.
- Animation separation: Reviewed and applied to the explicitly requested non-animation force measurement. The operator evaluates forces along caller-supplied root movement without generating or overriding authored poses, and it does not mutate supplied curves, timings or attachments on success or failure.
- Relative-frame coupling: Reviewed and applied. Root moves and carrier frames are supplied; the operation reads their published curves rather than re-simulating carrier motion. Each body is one group per statement/link, with frames attached to the given root/link chain; no group changes another's motion.
- Clearance pruning: Reviewed and inapplicable. This operation measures forces along known motion; collision/contact exclusion belongs to the caller's flight or steps, and no broadphase or winding is run here.
- Continuous clearance: Reviewed and inapplicable. No surface-pair separation over time is asserted; interval fitting of force curves is handled under Approximation/Geometric refinement.
- Geometric refinement: Reviewed and applied to curve fitting. `fitForces.ts` keeps pending sign crossings and splits intervals at bounding endpoints in declaration order; each segment is accepted or further subdivided within tolerance and `budget`/knot limits, and unresolved segments emit `undecided` warnings rather than claiming an accurate curve.
- Approximation: Reviewed and applied. Linear/cubic evaluation of smooth force laws uses Taylor remainder bounds over subintervals; where a bound cannot be derived, estimated error is reported as `undecided` from that second on. Curve values between computed knots stay within `tolerance` by the certified bound or are flagged; assumptions for unstated stream values carry an error share.
- Total cost: Reviewed and applied. Each law/body kind prepares once; force readings cost per statement, solid, piece and subdivision. Knot intervals stop at boundaries; ties re-evaluate only when active; pushes are separated from continuous forces. No simulation step is added beyond caller-supplied movement pieces and measured force subdivisions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One request owns prepared laws, root/link frame readers, fitted-curve state and scratch; none survives return. Within the request, frames, solid lists, fluid wave caches and public state are shared across laws of a body; an edit of a law or movement requires a fresh request and yields fresh findings. No global cache exists.

- satisfied: true
