# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: stateful crossing-detection session (`ISession`) tracking triangle surfaces, exclusions, permanent gives, dynamic AABB broadphase (`AutoMoviePhysicsBoxTree`), and incremental per-pair verdicts at `tolerance`, owned by Physics (`AutoMoviePhysicsSurfaceCrossing.prepare` delegating to `src/internal/surface-crossing/prepareSurfaceCrossing.ts`).

All structures trace strictly to `parts`, `exclusions`, `gives`, and `tolerance`, serving any multi-part crossing query across unrelated scenes without subject-specific branches, static geometry ownership leaks, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts` passed (`31/31`).

`takeCrossingPart.ts` previously borrowed labels and `prepareSurfaceCrossing.ts` read the caller's tolerance after preparation. Mutating either could mix old answers with new limits. Physics now copies per-part labels and captures the session tolerance with its exclusions and gives. The reported outcomes apply only to earlier implementations. Full suites, consumer checks and independent review are absent for the current implementation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Preparation takes one slot per part and snapshots only supplied labels. It indexes exclusions and permanent gives, retaining the greatest give per pair. It creates an empty tree without any adjacency sets, posed vertices, triangle searches or winding queries.
- Physical response: Reviewed and inapplicable. Penetration-depth inspection session with zero dynamic simulation starts.
- Coupling: Reviewed and applied. Tracks pairwise exclusions, same-group skips (`group`), permanent `gives`, and dynamic `allowances` per unordered pair `(min(a,b), max(a,b))` with no coupled mechanical solve.
- Collision pruning: Reviewed and applied. Owns a persistent dynamic AABB tree (`prepareBoxTree`) and per-part `partners` sets so only overlapping, non-excluded, different-group pairs enter narrowphase testing; counts `pairs`, `judged`, and `tests` in `ICoverage`.
- Continuous clearance: Reviewed and inapplicable. Evaluates instantaneous surface crossings at each `ISession.read` frame (continuous between-frame clearance belongs to `AutoMoviePhysicsSurfaceGap`).
- Contact and convergence: Reviewed and applied. There are no correction rounds. A read retains a pair with an unresolved budget or ambiguous depth in `left`. The exact sign operation applies to the reported distances and limits.
- Approximation: Reviewed and applied. Accounts explicitly for per-part vertex `error` and `tolerance` using exact sign orientation predicates so ambiguous depths near the limit report `reason: "error"` rather than guessing.
- Total cost: Reviewed and applied. For P parts, E exclusions, G gives and L supplied labels, setup takes O(P + E + G + L) work with 18 doubles per slot plus L captured label values and sparse maps. A dense preparation would need P(P − 1)/2 pair entries before seeing the first frame. Five thousand disjoint parts still require zero partner sets. Tree and labels live as long as their session. Aggregate memory and work with replacements have no matched run.

A numeric pair ordinal can alias another once P² exceeds the exact integer range. Preserve ordering and lookup identity for large part sets. An infinite matching allowance is distinct from a missing row. Both cases need coverage beyond the historical controls.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing an `ISession` once before repeated `read()` calls is justified because part slots, exclusions, gives, the dynamic box tree, partner adjacency, cached pair answers, and sorted pair keys persist across frames so stationary scenes pay zero re-judging (`coverage.judged === 0`, `coverage.tests === 0`).

No global caches exist, and all session state belongs to the caller. `AutoMoviePhysicsSurfaceCrossing.test.ts` (`33/33`) verifies `matches fresh ordered findings after in-place moves, allowance edits and undo` at `N = 8, 16` against fresh `prepare(parts).read(query)` with rejudgment counts `N - 1, 1, 0, 2, 1` and `0` on replay.

Previously, replacement into a partner's group kept the pair because only insertion checked the group. A bad bend could also leave earlier replacements applied without invalidating their answers. In `src/internal/surface-crossing/prepareSurfaceCrossing.ts`, the session checks all bent vertex counts against the final replacement shapes before changing slots. A rejected count leaves the previous reader intact. Retained and new neighbours both pass through `mayJudge`. A pair becoming internal loses its answer and both adjacency entries. Leaving a group triggers a new box query even at the same pose. The earlier motion sequence covers neither a failed bend after a replacement nor a group edit and undo. Both comparisons with fresh preparation remain unverified.

The label copy belongs to a slot until replacement. Direct `judge` labels remain borrowed for the duration of one call. `AutoMoviePhysicsSurfaceCrossing.test.ts` checks allowance changes in place and new shapes. Changing the source labels after `prepare` and changing them through a replacement need independent comparison.

[prepareSurfaceCrossing](../../src/internal/surface-crossing/prepareSurfaceCrossing.ts) uses an exact ordinal for each unordered pair. It uses numbers when P² is safe, then bigint ordinals for larger populations. Permanent gives, changing rules, answers and the resume cursor all use the same order. A matching infinite allowance now remains applicable in [prepareCrossingLaw](../../src/internal/surface-crossing/prepareCrossingLaw.ts).

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.ISession.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: per-frame crossing verdicts (`findings`, `left`, `coverage`) over all active surface pairs given updated `places`, optional `replaced` or `bent` parts, optional `allowances`, and test `budget`, owned by Physics (`AutoMoviePhysicsSurfaceCrossing.ISession.read`, implemented in `src/internal/surface-crossing/prepareSurfaceCrossing.ts`).

Every updated box, invalidated pair, and judged verdict traces strictly to changed `places`, `replaced`, `bent`, and `allowances`, leaving stationary pairs cached without subject-specific branches or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts` passed (`31/31`).

`move` validates bend sizes against the final replacement before modifying a slot. `findPartners` updates the index before visiting any neighbour. `permit` compares allowance contents including labels. The ring resumes at the first waiting key after the last attempt, while output stays in numeric pair order. The public pending-row and budget fairness cases predate the new path.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied for stationary and partial-motion frames: detects changed 12-float frames in-place, skips `findPartners()` completely when `moved.size === 0`, skips `sortedKeys` re-sort when `!keysDirty`, skips `judge()` completely when `pendingCount === 0`, and re-judges only pairs incident to moved parts or changed allowances (`AutoMoviePhysicsSurfaceCrossing.test.ts` checks `judged === 0, tests === 0` at rest and `judged === 2` when one part in a 60-part row moves).
- Physical response: Reviewed and inapplicable. Instantaneous geometric crossing evaluation with zero dynamic simulation starts.
- Coupling: Reviewed and inapplicable. Judges each candidate surface pair independently against its own give and allowances.
- Collision pruning: Reviewed and applied. Updates moved leaves in the persistent `AutoMoviePhysicsBoxTree` (`tree.put` / `tree.drop`), drops non-overlapping partners via `doCrossingBoxesMeet`, queries only overlapping boxes via `tree.visit`, filters out same-group and excluded pairs (`mayJudge`), and reports exact `coverage.pairs`, `coverage.judged`, and `coverage.tests`.
- Continuous clearance: Reviewed and inapplicable. Single-moment crossing check; continuous motion bounds are owned by `AutoMoviePhysicsSurfaceGap`.
- Contact and convergence: Reviewed and applied. Floor the nonnegative probe budget once and cap it at the greatest exactly decrementable integer. Only successful reservations enter a triangle comparison, nearest call, label candidate or winding probe. Keep a failed pair pending, an uncertain depth open and a completed contact in the ordered result. There is no iterative physical response.
- Approximation: Reviewed and applied. `isTouchByBoxes.ts` first bounds a closed pair's overlap on a world axis including both errors. Its second test uses outward support bounds from `boundBoxGap.ts`. `noteCrossingDepth.ts` resolves uncertain sums from both original error values. An open sheet may require a cut even when its overlap layer is thin.
- Total cost: Reviewed and applied. For P slots, A active pairs and U indexed bent vertices, the scan reads at most 12P pose components and 3U coordinates. A stationary frame emits ordered results in O(A) without making new partner sets, posing parts or repeating completed probes. A moved leaf with a contained box and unchanged group needs zero new partner searches. Repeating the whole calculation would search every nonempty box and repeat each completed verdict. The historical 60-part case requires zero rejudgments at rest and two after the middle move. No same-revision work run covers box-only judgments and fractional budgets.

The old count hid nearest and winding calls after exhaustion. A slit could also compare an absent endpoint. `src/internal/surface-crossing/measureInsideDepth.ts` and `measureCrossedSides.ts` now reserve each probe before entering Geometry. A failed reservation returns through `readCrossingPair.ts` with no answer, so the session keeps the ordered pair in `left` with reason `budget`. A second label search that runs out of work also stops the pair. If an edge has no representable interior share, the unresolved interval contributes an open decision. The session counts from at most `Number.MAX_SAFE_INTEGER` so an unlimited request no longer subtracts two infinities.

For B whole permitted tests, at most B triangle, nearest, label-candidate and winding probes can proceed. A region whose first vertex is strictly inside beyond its error needs one nearest query to decide its side and depth, plus one winding query. The former path repeated the nearest query. A surface with no face left after welding needs zero probes. These are source bounds. The earlier `AutoMoviePhysicsSurfaceCrossing.test.ts` results do not measure actual calls at the last permitted probe, the infinite budget, or a slit interrupted between endpoints.

The pending ring stopped at zero before considering even a box-only judgment. Keep expensive pairs pending without rotating the ring on an unattempted probe. Check the zero-budget and resumed outputs against the standalone judgment.

The same unresolved pair used to enter the box classifier again on every exhausted read. A pending narrow search has already failed that box proof. Preserve the result while only the budget or allowances change, and invalidate it on a changed shape, error or placement.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Incrementally updating the prepared box tree, partner adjacency, cached `answers`, `laws`, `sortedKeys`, `moved`, `waiting`, owned `slot.local`, and defensive allowance snapshots across `ISession.read` calls avoids full broadphase rebuilds and re-judging of unaffected pairs.

After moves and undo back to prior frames, `answers` are invalidated and recomputed cleanly to match a fresh session with deterministic sorted pair order. No global caches exist, and `AutoMoviePhysicsSurfaceCrossing.test.ts` (`33/33`) verifies `matches fresh ordered findings after in-place moves, allowance edits and undo` at `N = 8, 16` against fresh `prepare(parts).read(query)` with `judged` equal to `N - 1, 1, 0, 2, 1` and `0` at rest.

An empty slot previously reentered the moved set at rest because it had no box. The frame scan now skips empty shapes. Replacement still removes their previous leaves and pairs. `boxCrossingPart.ts` compares each new face with the previous enclosure. If both boxes remain within their old bounds and neither group changes, an overlap can only be a previous partner. A changed endpoint still invalidates its narrow result. Only a new box, expansion or group change requires a tree visit. Thus M shrinking boxes without group changes require zero partner searches instead of M, plus the existing adjacency checks.

`permit` formerly cleared every prepared law on any allowance edit. It now invalidates only the changed pair lists, including insertions and removals. `lawFor` shares one zero allowance and retains other laws by ordered pair for the session. The number of these entries cannot exceed the union of permanent gives and current windows. No placements or findings are stored in a law. Tree visits on contraction, unrelated allowance edits, grouped replacement, refused bends and restoration still need comparison with fresh sessions and the existing ordered motion cases.

The copy in `measureCrossingExtent.ts` replaces the separate full bend copy. The first bend allocates an owned coordinate array and later bends of that slot overwrite the referenced entries. A changed placement invalidates its inverse. A changed group discards now-internal pairs even if the box did not change. Posed parts and laws belonging to other slots retain their previous results.

The pending ring now checks a box-only decision even when no more geometric probes are available. Only an attempted narrow search advances the fairness cursor. A pending pair can still require another box check on the next call. A negative or invalid probe limit cannot buy a test.

[prepareSurfaceCrossing](../../src/internal/surface-crossing/prepareSurfaceCrossing.ts) remembers an unresolved box comparison in `needGeometry`. Repeated exhausted reads and allowance-only changes keep that result. A move, bend or replacement invalidates it for every retained neighbour. Removal also drops the pending key.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.prepareShape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: reusable shape handle (`IShape`) holding `vertices`, original mesh reference, distinct-used-vertex index table (`usedVertices`), rest-frame extent box (`extent`), and lazy triangle-form builder (`form()`), owned by Physics (`AutoMoviePhysicsSurfaceCrossing.prepareShape` delegating to `src/internal/surface-crossing/prepareCrossingShape.ts`).

The operation reads only `positions`, `indices`, and `closed` (refusing malformed positions and indices in `prepareCrossingShape.ts`) so any number of placed surfaces and sessions can share one shape's BVH and edge topology without duplicating triangle preprocessing, subject-specific rules, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts` passed (`31/31`, including `refuses incomplete and out-of-range triangle data before building the form`).

The old `prepareCrossingForm.ts` could weld a referenced corner to an earlier unused vertex at the same point. Moving only that unused vertex in a bend then put a triangle outside its own box. `weld` now orders only used vertices, resolving equal positions by the first used index. `AutoMovieGeometryMath.createMeshEdgeKey` preserves edge identity when the squared vertex count exceeds the exact integer range.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `prepareCrossingShape.ts` checks complete triples and integer indices once while indexing the used vertices. `measureCrossingExtent.ts` reads three coordinates per distinct referenced vertex. The first narrow query builds welded faces, edges, components and Geometry's hierarchy. A disjoint request needs none of those.
- Physical response: Reviewed and inapplicable. Rest-shape mesh indexing and lazy BVH preparation with zero simulation starts.
- Coupling: Reviewed and inapplicable. Prepares one standalone triangle shape independently of other parts.
- Collision pruning: Reviewed and applied. Precomputes the exact rest-frame tight bounding box `extent` over distinct used vertices so downstream `place`, `judge`, and `SurfaceGap.prove` can prune disjoint pairs with zero triangle reads and zero BVH construction.
- Continuous clearance: Reviewed and inapplicable. Static shape preparation with no motion interval.
- Contact and convergence: Reviewed and inapplicable. Single-pass indexing (`O(V + I)`) with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact vertex indexing and exact min/max AABB extent over used vertices.
- Total cost: Reviewed and applied. With V vertices, I indices and U referenced vertices, initial indexing costs I checks, a V-byte temporary bitmap and at most 4U retained bytes for the sparse index. Dense use needs no retained index. The first form sorts U indices instead of V. The source-numbered representative and adjacency arrays still scale with V. `#8332` checks 3U caller reads against 3I corner reads. The unused coincident corner, memory and whole-request cost have no results on the changed code.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing an `IShape` once and sharing it across arbitrarily many `place()` surfaces and `prepare()` sessions is justified because rest-frame extent, `usedVertices`, and lazy `form()` (`prepareCrossingForm`) are invariant across all rigid placements.

Lazy memoization (`form ??= prepareCrossingForm(...)`) lives solely on the caller-owned shape instance with no global cache, ensuring zero preparation on subsequent reads after the first overlap. Verified by `AutoMoviePhysicsSurfaceCrossing.test.ts` (`31/31`, including `poses shared vertices only once while partners move away and return` against fresh `place(BIG, origin)`).

The copy sorted during welding never reorders `usedVertices`. `poseCrossingPart.ts` reads the same referenced set as the extent. Topology and source arrays remain immutable under `IShapeProps`. Separate bends share the rest form and keep their coordinates and world bounds independent. The historical 30-instance case does not cover the changed weld set.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: placed surface handle (`ISurface`) pairing a prepared `IShape` with its 12-float world frame, optional bent `positions`, vertex `error`, and world AABB (`slot.box`) without transforming mesh vertices eagerly, owned by Physics (`AutoMoviePhysicsSurfaceCrossing.place` delegating to `src/internal/surface-crossing/placeCrossingShape.ts`).

The operation depends solely on `shape`, `frame`, optional `positions`, and optional `error`, serving both `AutoMoviePhysicsSurfaceCrossing.judge` and `AutoMoviePhysicsSurfaceGap` (`prove`, `holds`, `prepareWay`) with no subject-specific branches or kinematics scheduling. In an earlier implementation, the full `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts` (`30/30`) passed in the CI engine suite.

`placeCrossingShape.ts` used to keep the caller's bend buffer after measuring its extent. Reusing that buffer could change later posing under a stale box. The placement now captures the used coordinates during the extent pass. The earlier check cannot verify buffer reuse.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Unbent placement copies the twelve frame entries without reading a rest vertex. A bent placement reads 3U coordinates once into its own array and measures the same values. `boxCrossingPart.ts` skips a shape without triangles.
- Physical response: Reviewed and inapplicable. Pure rigid/bent surface placement with zero simulation starts.
- Coupling: Reviewed and inapplicable. Places one surface independently of other surfaces.
- Collision pruning: Reviewed and applied. Computes only the 6-float world AABB (`boxCrossingPart`) from `slot.extent` and `slot.place` (O(1) for unbent shapes), deferring world-space vertex transformation (`poseCrossingPart`) until a pair actually overlaps at the box level.
- Continuous clearance: Reviewed and inapplicable. Places a surface at one moment; swept motion across two placements is handled by `AutoMoviePhysicsSurfaceGap.prepareWay`.
- Contact and convergence: Reviewed and inapplicable. Direct placement with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact affine frame copy and exact transformed extent box.
- Total cost: Reviewed and applied. A rigid placement owns a 12-double frame and six-double box. A bend adds a six-double extent and 3V doubles of addressable coordinate storage to preserve source indices. For U referenced vertices among I corners, there are 3U input reads including capture, versus 3V + 3U for a full copy and reread. There is no second pass over the caller's buffer. The `#8332` work and disjoint-pair controls and a mutation followed by undo remain unverified on this revision.

The earlier box added translation first. With translation 2^54 m and local contributions −2^54, 1 and 0 m its lower face could be 1 m while a posed vertex rounded to 0 m. `src/internal/surface-crossing/boxCrossingPart.ts` now uses the same product order and final translation as `poseCrossingPart.ts`. Each rounded product lies between the two endpoint products, and addition in the same order preserves the enclosure. `lowerSum` and `upperSum` then expand the faces outward for the stated vertex error. The cost stays at three axes with three local contributions each and no vertex reads for rigid placement. `placeCrossingShape.ts` rejects an incomplete bend before computing an extent. The earlier results do not cover cancellation, outward error rounding or the new bend refusal.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing an `ISurface` once and passing it to multiple `judge`, `prove`, `holds`, or `prepareWay` calls is justified because its world AABB (`slot.box`), bent extent, and lazily posed world vertices (`poseCrossingPart` cached on `slot.posed`) are reused across all pairs sharing that placement.

No global caches exist, and `AutoMoviePhysicsSurfaceCrossing.test.ts` (`31/31`) verifies `poses shared vertices only once while partners move away and return` (`reads - before === positions.length`, matching fresh `place(BIG, origin)` across `x = 0.9, 2, 0.8, 0.9`).

The posed tree is created only for a surviving query. Each subsequent partner sees the same frame and captured coordinates. `readGapInverse.ts` likewise retains only this placement's inverse or singular result. Reusing the input buffer for another placement cannot alter the earlier one.

- satisfied: false

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Requested result: standalone pair crossing verdict (`IVerdict`: `"clear"`, `"open"`, `"budget"`, `"admitted"`, or `"beyond"` with `tests`, and depth/point/labels/cut for penetrating pairs) between two placed surfaces `a` and `b` at `tolerance` under `budget`, owned by Physics (`AutoMoviePhysicsSurfaceCrossing.judge` delegating to `src/internal/surface-crossing/judgeCrossingPair.ts`).

All outputs trace directly to `a`, `b`, optional `give`, optional `allowances`, `tolerance`, and `budget`, sharing the exact narrowphase `readCrossingPair` engine used by `ISession.read` with no subject-specific branches or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsSurfaceCrossing.test.ts` passed (`31/31`).

The two public paths use `isTouchByBoxes.ts`, then the same `readCrossingPair.ts` law. `judgeCrossingPair.ts` floors the budget before the first narrow query. A fractional remainder never admits a probe. A disjoint or certified shallow pair needs no verdict from Geometry.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Returns `{ type: "clear", tests: 0 }` immediately without posing vertices or constructing `ICrossingLaw` when either shape is empty, world AABBs do not meet (`!doCrossingBoxesMeet`), or closed boxes touch within `tolerance` (`isTouchByBoxes`); reuses module-constant `EMPTY_JUDGED_ALLOWANCES` when no allowances are given (`AutoMoviePhysicsSurfaceCrossing.test.ts` verifies `tests: 0` on disjoint and face-touching fine meshes).
- Physical response: Reviewed and inapplicable. Geometric penetration-depth verdict with zero dynamic simulation starts.
- Coupling: Reviewed and inapplicable. Evaluates one caller-selected surface pair independently.
- Collision pruning: Reviewed and applied. Prunes via world AABB overlap (`doCrossingBoxesMeet`) and closed-box touch check (`isTouchByBoxes`) with zero narrowphase tests before entering `readCrossingPair` BVH/edge/winding checks, reporting exact spent `tests` in the verdict.
- Continuous clearance: Reviewed and inapplicable. Evaluates one static pair placement; swept motion belongs to `AutoMoviePhysicsSurfaceGap`.
- Contact and convergence: Reviewed and applied. No impulse or correction rounds are started. `measureInsideDepth.ts` uses the two endpoint differences from the actual rounded midpoint to bound label travel. It deducts the combined error downward from the touch allowance. If no interior share is representable it leaves the pair open. A refused probe returns `budget`.
- Approximation: Reviewed and applied. With depth 1, allowance 0.5 − 2^-54 and tolerance 0.5, nearest rounding of the excess gives 0.5. Its upper endpoint exceeds 0.5. `noteCrossingDepth.ts` uses the upper endpoint for a strict binary64 limit and `binary64SumProductsSign` when the error interval overlaps the limit. It compares equally rounded excesses before replacing a witness. The decision is exact for the reported depth. The underlying nearest-distance and edge reach computations still need independent accuracy checks.
- Total cost: Reviewed and applied. Disjoint pairs, closed pairs separated to tolerance by a world axis, and exhausted unresolved pairs need zero triangle or winding probes. The oblique bound may prepare up to two inverses. For B whole permitted probes the search spends at most B. A label window prepares a row and optional label sets, while `a.labels` and `b.labels` require no posed-part copies. The public standalone and session parity cases require equal depth, labels and probe counts at the budget boundary. Arithmetic, allocation and consumer results remain unverified.

The previous slit and region searches could exceed the stated limit while reporting only the limit. `src/internal/surface-crossing/measureCrossedSides.ts` stops before a refused label or distance query and propagates a missing endpoint without dereferencing it. A completed far-side maximum can serve another cut in that region. A search stopped on exceeding the opposite depth cannot establish that maximum and is never stored as one. `measureInsideDepth.ts` uses the first off-surface vertex's nearest result for both side and depth because its distance exceeded the early exit threshold. A nearer sample obtained by early exit can skip a second search only if its distance already proves that it cannot improve the finding.

`readCrossingPair.ts` propagates a refused probe to `judgeCrossingPair.ts` as a budget verdict. A fully welded-away surface has zero triangles to compare. A representable edge interval without an interior midpoint stays open unless a breach is established. The previous public runs do not establish the new probe counts or results for interrupted slit, containment and label searches. Full consumer verification and independent review are pending.

A region pair needs the same collision-free identity as a welded edge. The previous product key can conflate two regions at large counts. Also distinguish an explicit unbounded allowance from the absence of an applicable row.

A triangle with edges of size 10^100 has a representable area but squaring its normal overflows. [findStrictestPlace](../../src/internal/surface-crossing/findStrictestPlace.ts) can then infer zero weight change and skip a stricter label. [reachBesideTriangle](../../src/internal/surface-crossing/reachBesideTriangle.ts) used a rounded closest distance and chord fraction as if each were conservative. Bound the admitted reach from above on distance and below on share before skipping a span.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct one-pair invocation over caller-prepared `ISurface` handles is justified when callers perform their own broadphase pair selection, reusing each `ISurface`'s cached `slot.box`, `slot.posed` vertices, and shared `IShape.form()` across all pairs that reference the same surface.

No global caches exist, and identical inputs yield identical verdicts and test counts across edits and undo. Verified by `AutoMoviePhysicsSurfaceCrossing.test.ts` (`31/31`, including `poses shared vertices only once while partners move away and return` matching fresh `place(BIG, origin)`).

The pending and completed session results never enter standalone `judge`. Labels and `only` selections are read for this pair, the shared pose is retained, and strict excess ties preserve source order. Changes to a budget, give, filter or allowance must agree with a fresh call after undo.

[measureCrossedSides](../../src/internal/surface-crossing/measureCrossedSides.ts) uses Geometry’s exact endpoint keys for region pairs. [noteCrossingDepth](../../src/internal/surface-crossing/noteCrossingDepth.ts) computes the incumbent upper excess once and calls the sign predicate only on a distinct tie. Controls for an infinite named allowance, matching region identifiers and budget resumption have no current run.

[findStrictestPlace](../../src/internal/surface-crossing/findStrictestPlace.ts) bounds the opposite edge from above and each component of the area vector from below. A collapsed or unresolved denominator retains every possible label. [measureToCrossingTriangle](../../src/internal/surface-crossing/measureToCrossingTriangle.ts) now clamps the two suggested shares to a valid convex combination and bounds its residual from above. [reachBesideTriangle](../../src/internal/surface-crossing/reachBesideTriangle.ts) rounds the chord fraction down and charges interpolation error for a longer proposal. Previous probes cannot establish error, contact or total-work controls for these changes.

- satisfied: false
