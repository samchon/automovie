# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's parts, exclusions, gives and tolerance to `src/internal/surface-crossing/prepareSurfaceCrossing.ts#prepareSurfaceCrossing` and returns an `ISession` whose `read` judges ordered pairs at each supplied reading. Parts reference prepared shapes and carry error labels/group exclusions; readings supply places, optional replaced/bent updates, allowances, optional `ask` filter and budget. Physics owns crossing depth and pair state; all surface geometry and depths come from caller data. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only pairs whose boxes meet and pass group/exclusion/`ask` filters are judged; pairs not moved and with unchanged allowances/laws reuse their prior answer; static scenes pay zero work. `ask` receives near pairs in pair order before judging and can skip a pair with zero probes.
- Animation separation: Reviewed and applied. Surfaces are placed by caller-supplied frames/positions at each reading; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Each part has a supplied frame/bend; pair laws/depths are evaluated in world coordinates without re-simulating carriers or attachments. Groups encode parts moving together and are excluded from mutual judgement.
- Clearance pruning: Reviewed and applied. Dynamic AABB trees over part shapes are built/updated and queried to produce near pairs; tree refit updates only moved leaves/ancestors, stale boxes refit before query, and pair probes descend only overlapping boxes. Winding/inside queries occur only for containment/closed-solid depth, and triangle pairs are searched by BVH before exact metrics.
- Continuous clearance: Reviewed and inapplicable. A session `read` judges one supplied arrangement; no time interval or swept motion bound is asserted. `SurfaceGap` handles interval proofs.
- Geometric refinement: Reviewed and applied. Bucket budget limits probes; each reading resumes behind previous unfinished pairs when nothing changes, and a pair exceeding the whole budget restarts next time and stays left. `open`/`error` is reported when depth lies within vertex/rounding error, a cut side is ambiguous, overflow occurs or budget ends—never a false clear/finding.
- Approximation: Reviewed and applied. Vertex error and binary64 rounding widen depth and tolerance decisions; `measureInsideDepth`/cut/witness distances use Geometry exact orientation signs and conservative clipping; labels/allowances are compared with boundary tolerance and ambiguous cases become `left`/`error`. Exact clipped depth is bounded within stated tolerances; no interpolation across poses.
- Total cost: Reviewed and applied. Shapes prepare indexes once per shape (shared by parts/surfaces); tree construction/refit is incremental per moved part; pair state caches previous verdict/law and only recomputes moved or allowance-changed pairs. A reading allocates only near-pair/temp records needed for judged pairs and releases scratch; budget bounds total probes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The session owns boxes, pair answers, labels/exclusions/gives copies and scratch for its caller; inputs are copied where mutable, while prepared shapes are immutable and shared across parts/sessions. Reads update only moved parts/boxes and retain valid pair answers across readings; a replaced surface or invalidated pair drops its state, and no session state is global. Edited shapes create fresh sessions; no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.ISession.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ISession.read` is implemented by the session from `prepareSurfaceCrossing` and takes one `IReading` with part poses, optional replaced/bent updates, allowances, `ask` filter and budget. It returns findings for pairs deeper than admitted, undecided `left` pairs and coverage counts (near pairs, judged, `tests` counter). Physics owns stateful pair updates and verdicts; all reading data comes from the caller and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Parts whose frame/vertices did not change keep previous boxes/answers unless allowance/law changed; `ask` is called once per near pair in order; skipped pairs cost zero probes and retain known state; budget is applied cumulatively across pairs with resumable left list.
- Animation separation: Reviewed and applied. Reads apply caller-supplied frames/bends; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Frames and bends are prescribed per part; same-group parts are not judged against each other, and cross-part relations are evaluated from supplied world poses without carrier replay.
- Clearance pruning: Reviewed and applied. Refits box trees for moved parts and computes near pairs via tree overlap before triangle probes; `ask` can prune pairs before any depth check; narrowphase uses BVH descent and exact signs only for candidate triangles. No full all-pairs scan when boxes separate.
- Continuous clearance: Reviewed and inapplicable. One instant reading; no interval or swept clearance is asserted.
- Geometric refinement: Reviewed and applied. Probe budget caps per reading; unfinished pairs resume in following readings, a pair costing more than total budget remains left and restarts, and `left` with `budget`/`error` prevents unresolved pairs from being reported clear/found.
- Approximation: Reviewed and applied. Vertex error rounding widens depth/threshold; ambiguous cut side or near-tolerance depth returns `left`/`error`; allowance boundary is checked with tolerance, and label/cut geometry uses exact orientation signs rather than rounded approximations.
- Total cost: Reviewed and applied. Incremental tree updates and cached answers make unchanged readings cheap; only near/moved/allowance-changed pairs are judged. Allocated near-pair temp data is scoped to the reading; `tests` counter is reported and bounded by budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

State is session-scoped: moved part boxes/answers are updated in place and unchanged valid answers are preserved; replaced parts get new shape state; inverse allowances/exclusions change only affected pairs. Caller arrays are copied so later edits do not silently alter stored laws; no history array beyond per-part cache remains, and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.IReading.ask

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IReading.ask` is the optional caller callback invoked by `ISession.read` once for each near pair whose boxes meet, in pair order, after all parts are placed and before judging. It receives the pair numbers and current positioned surfaces, returns metres the pair always admits at this moment (>=0) or null to pass the pair over. The session uses it to prune pairs without reading session state; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is called only for near pairs that survive group/exclusion filters; null skips the pair with zero probes, while a numeric result raises the admitted depth for that pair without changing other pairs.
- Animation separation: Reviewed and applied. The callback inspects supplied surfaces/positions and returns a depth only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated by invocation.
- Relative-frame coupling: Reviewed and inapplicable. It concerns one near pair at the current reading; no carrier replay or reaction group is formed.
- Clearance pruning: Reviewed and applied. Returning null excludes the pair before narrowphase, while a returned allowance can let a pair be reported permitted without a deeper search. Skipped state stays until a part moves, as with other near pairs.
- Continuous clearance: Reviewed and inapplicable. One reading instant; no interval claim.
- Geometric refinement: Reviewed and inapplicable. The callback returns an allowance, not a root-refinement bound; the session's budget/tolerance still governs unresolved pairs.
- Approximation: Reviewed and applied. Returned value must be a nonnegative admitted depth; the session combines it with session gives by maximum and includes tolerance in the limit. Invalid/nonfinite results are rejected through budget/subtraction semantics rather than trusted.
- Total cost: Reviewed and applied. At most one callback per near pair per reading where the session is called; skipped pairs avoid all triangle probes and cache remains valid until a part moves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and may depend on the current reading/surfaces; its result is copied into the pair state for that reading and recomputed only when the pair is near again after movement/allowance change. No state is retained globally.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.prepareShape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareShape` forwards shape positions, triangle indices and closed flag to `src/internal/surface-crossing/prepareCrossingShape.ts#prepareCrossingShape` and returns an opaque `IShape` carrying vertex count. Prepared shapes are immutable and shareable by any number of parts/surfaces/sessions; triangle topology/index structures are built once per shape. Inputs are caller geometry; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Positions and indices are validated/copied once; triangle topology and any closed-surface metadata derived from indices are built once and reused. Empty triangle lists produce an empty shape without topology build.
- Animation separation: Reviewed and applied. Shape preparation reads static geometry only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Shape is in its own local frame and independent of any part placement; no coupling group is created.
- Clearance pruning: Reviewed and applied. Index-derived topology and vertex connectivity are built to support later triangle/hierarchy pruning; no spatial pair query occurs at preparation.
- Continuous clearance: Reviewed and inapplicable. Static shape preparation makes no interval claim.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Positions are retained exactly as supplied; closed flag/orientation-derived metadata is validated with exact/index-based checks, and unreadable/malformed topology throws/reports instead of approximating closure.
- Total cost: Reviewed and applied. O(vertices + triangles) once per shape, reused by all parts and sessions; repeated placement does not rebuild topology or index arrays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned shape owns immutable copies/topology of the caller's input; it is intended to outlive individual surfaces and sessions, shared by reference. No mutable prepared state is stored and no global cache exists beyond the caller-held shape; editing geometry requires a new shape.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`place` forwards a shape, 12-number world frame, optional bent positions and optional vertex error to `src/internal/surface-crossing/placeCrossingShape.ts#placeCrossingShape` and returns an `ISurface`. The surface binds the shape and its current placement/bend for one or more pairs; world vertices are carried from the shape's local coordinates when first needed. Inputs are caller shape/frame/positions; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Placement copies the 12 frame numbers and stores optional positions compactly; no world vertices are computed until a pair query needs them, saving work for unused surfaces. Moved parts can be updated through session `bent` without creating a new surface.
- Animation separation: Reviewed and applied. Placement applies a caller-supplied rigid frame (possibly stretched/mirrored) and optional bent coordinates; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. The frame is the caller's prescribed world transform; placing it requires no carrier simulation and the surface carries no dynamic reaction.
- Clearance pruning: Reviewed and applied. The prepared shape's local topology/indices are reused; world-box and tree preparation are deferred until a pair is near, and if the surface is never near no world vertices are consumed.
- Continuous clearance: Reviewed and inapplicable. One placement has no time interval.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Linear frame transform is evaluated in binary64; optional error is copied for later widening. A bent surface's positions are taken as exact at that moment with declared error, not interpolated between places.
- Total cost: Reviewed and applied. O(1) frame copy plus O(points) only for supplied bent positions; world vertices and boxes are computed lazily once per placement and reused for all pair readings; topology stays shared from shape.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A placed surface owns its copied frame/bend metadata; local shape/topology reference is immutable and shared. World vertices/boxes computed during a pair query live in the surface/session and are recomputed only after a bend/frame replacement; an edit creates a new placement or session state, and no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsSurfaceCrossing.ts#AutoMoviePhysicsSurfaceCrossing.judge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`judge` forwards two judged sides with labels/only subsets, optional give, allowances, tolerance and budget to `src/internal/surface-crossing/judgeCrossingPair.ts#judgeCrossingPair`. It returns a one-pair verdict: clear/open/budget (undisputed) or admitted/beyond depth with witness point, labels, depth, allowed depth, cut length and `tests` spent. Inputs are caller surfaces/depths; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A pair whose shaped boxes do not meet returns clear with zero probes; otherwise `tests` count triangle pair checks, nearest search and inside probes up to budget, stopping on first proven breach or clear exclusion.
- Animation separation: Reviewed and applied. One pair of prescribed surfaces is judged; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Surfaces carry prescribed world placements; the query compares them in world coordinates without re-simulating carriers or attachments.
- Clearance pruning: Reviewed and applied. Box-tree descent prunes triangle pairs by separated boxes before exact triangle-edge checks; allowance region labels limit counted vertices/sides; an outside box returns clear without narrowphase. Exact orientation signs are used only on surviving pairs.
- Continuous clearance: Reviewed and inapplicable. One supplied instant is judged; no interval clearance is asserted.
- Geometric refinement: Reviewed and applied. Probe budget is enforced exactly; a pair unresolved near tolerance/error or ambiguous cut side returns `open`, and spent budget returns `budget`, never `clear` or `admitted/beyond` without proof. Cut depth is obtained by bounded side search over crossing edges.
- Approximation: Reviewed and applied. Vertex error and binary64 rounding are included in depth/limit comparisons and cut-side decisions; tolerance boundary places are admitted only with exact sign plus tolerance, and ambiguous/near-limit cases return `open`.
- Total cost: Reviewed and applied. Work is counted as `tests` bounded by caller budget; box separation returns in zero probes; tree descent reuses shaped local topology; candidate probes only read needed vertices/edges and no list of all triangle pairs is materialized.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`judge` prepares tree/query scratch for one pair using the shared shapes and supplied surfaces, then releases it on return; no answer or geometry is cached between calls. An edited placement/surface is read directly, and no global cache exists.

- satisfied: true
