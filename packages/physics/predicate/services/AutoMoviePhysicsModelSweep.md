# src/services/AutoMoviePhysicsModelSweep.ts#AutoMoviePhysicsModelSweep.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` forwards the caller's `IAutoMovieGeometryModelSweep` prescribed model-transition description to `src/internal/model-sweep/modelSweep.ts#modelSweep` and returns the resulting `IAutoMovieModelSweepSample`. The transition phases, stationary obstacles and geometry queries are all supplied by the caller; Physics owns the earliest-contact timing scan and its phase witnesses. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only phase intervals where the moving model can meet an obstacle are advanced; a static obstacle far from the motion is excluded by its bounds; missing colliders are reported via the current reader finding; an empty obstacle list returns the target phase without searches.
- Animation separation: Reviewed and applied. The sweep evaluates a caller-specified prescribed transition; no dynamics simulation starts, no authored pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Moving model and stationary obstacles use supplied transition poses/frames; each pair is advanced independently under the phase motion and no carrier reaction is solved. The scan produces one phase witness per first contact and stops.
- Clearance pruning: Reviewed and applied. Bounding boxes of moving geometry in each phase slab and stationary obstacle boxes prune pairs before narrowphase; speed bounds grant free advance without a query when clearance exceeds travel; no winding query is used unless the supplied geometry reader requires it.
- Continuous clearance: Reviewed and applied. Conservative advancement uses upper/lower gap bounds and maximum relative speed to license advance over each phase interval; unresolved gaps or unbounded speeds stop with uncertainty at the obstacle starting phase rather than skipping. It advances phase by phase over the full transition.
- Geometric refinement: Reviewed and applied. Only an upper gap at or below the threshold proves contact; a single-axis box keeps zero fallback and other pairs use 1 µm tolerance. The lower gap above threshold divided by upper speed gives the advance; longer trials up to lower gap/speed need a measured witness and re-enter the heap at their phase. A stalled phase or more than 65,536 advances reports uncertainty at the original obstacle, and budget exhaustion supplies no exclusion.
- Approximation: Reviewed and applied. Phase slabs use conservative boxes and speed bounds; a one-micrometre fallback tolerance and witness gap bounds are outward-conservative. Unbounded speed or unresolved gap returns uncertainty rather than assuming a contact/phasing.
- Total cost: Reviewed and applied. Each phase advances monotonically in a heap ordered by phase then declared pair; contacts terminate at first witness, and a trial needing a measured witness re-enters once. Work grows with phases, obstacle boxes and narrow queries; static/far obstacles cost only box checks, and the 65,536 advance cap bounds worst-case iterations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sweep owns its heap, phase bounds and scratch per call and retains nothing after return; the provided geometry reader/model handles are caller-owned and read without mutation. No prepared box/hierarchy is rebuilt redundantly across phases within the call; changing the transition rebuilds fresh phase data, and no global cache exists.

- satisfied: true
