# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`weigh` reads the caller's resolved rig, rest mass records and coordinate reader. It scans links for contents, builds a link lookup only when at least one link has contents and returns `masses` itself when none does. For each content link it calls `src/internal/contents-weighing/fillLink.ts#fillLink`, which evaluates room fill through `readFill.ts`, `spanFill.ts` and `findChannel.ts`, removing rest contents and adding current contents by parallel-axis addition. Output masses replace only changed entries; all inputs are caller-supplied and no branch names a subject.

Physics owns contents mass/centre/inertia updates; the caller owns rig and coordinate values.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. If no link has contents, `weigh` returns the original `masses` reference with zero output allocation. The link map visits each link once, and only content-bearing links with changed fill are recomputed; unchanged rooms skip addition.
- Animation separation: Reviewed and applied. The operation evaluates mass properties at supplied coordinate values; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Each link's mass is updated independently in the rig/model frame; no coupling group or carrier motion is simulated.
- Clearance pruning: Reviewed and inapplicable. There are no spatial pairs or queries.
- Continuous clearance: Reviewed and inapplicable. One coordinate state is evaluated.
- Geometric refinement: Reviewed and applied to cancellation. When changed rooms produce residual mass below `16 * EPSILON` of the rest scale, the result is zeroed as floating cancellation rather than reporting negative/nonexistent mass.
- Approximation: Reviewed and applied. Room fill interpolation uses the rig's declared rows directly with binary64 interpolation; a residual after removing rest contents is bounded by 16 ulps of the rest mass scale, and values outside the last row use the end row span.
- Total cost: Reviewed and applied. For L links and C content channels, the scan is O(L + total content refs); coordinate values are cached per coordinate when more than one channel ref exists, avoiding repeated `read` calls; a single `Float64Array(10)` scratch is reused across links; output array is allocated only when some link changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No input or output is cached across calls; the local link map, channel resolver, read cache and load buffer belong to one call. The result follows only from current rig, masses, reader and coordinate values, so edit/undo reproduces fresh masses and no global state exists.

- satisfied: true

# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.IProps.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IProps.read` is the caller callback returning a coordinate's value by coordinate number for the requested instant. `weigh` uses it to read room fill while keeping mass computations in Physics. No branch names a subject; values come solely from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is invoked only for coordinate ids referenced by content channels of a content-bearing link; repeated ids are cached once per call when more than one channel reference exists. A rig with no contents invokes it zero times.
- Animation separation: Reviewed and applied. The callback supplies scalar coordinate values; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated by the call.
- Relative-frame coupling: Reviewed and inapplicable. Coordinate values are scalar inputs to independent link mass updates; no carrier or attachment motion is simulated.
- Clearance pruning: Reviewed and inapplicable. No spatial queries occur.
- Continuous clearance: Reviewed and inapplicable. Values are read at one requested instant.
- Geometric refinement: Reviewed and inapplicable. No solver or refinement runs.
- Approximation: Reviewed and inapplicable. Coordinate values are taken as supplied; no interpolation is performed by this callback contract.
- Total cost: Reviewed and applied. At most one call per distinct referenced coordinate per `weigh` call due to the lazy read cache, and zero calls when no link has contents.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and read only during the enclosing `weigh` call; Physics retains no coordinate value after return and keeps no cache across calls. There is no global state.

- satisfied: true
