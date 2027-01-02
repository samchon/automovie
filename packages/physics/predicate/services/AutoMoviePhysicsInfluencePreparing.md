# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's body, laws, gravity, interval and tolerance to `src/internal/influence/prepareInfluence.ts#prepareInfluence`. It returns an `IReader` with jump seconds, pushes, even/dissipative/free flags, limits, force size/variation/change/enclosure bounds, `release`, and state/time `read` callbacks writing force and moment. Inputs are all caller-supplied; Physics owns influence law composition and bounds, and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Only laws reaching the body are prepared; time interval is clamped/ordered, pushes are separated, unchanged frames are shared by identity, and wave/shared readers are prepared once per statement/fluid. A zero-body or no-law request returns an even zero reader without geometry reads.
- Animation separation: Reviewed and applied. Preparing a state-dependent force function does not start a dynamics simulation, override an authored pose or mutate supplied curves, timings or attachments; it evaluates laws on caller-supplied state/second and reports assumptions/unreadable statements.
- Relative-frame coupling: Reviewed and applied. Frames on links, moving frames, told frames and made frames are evaluated from the caller's supplied movements/frames; no carrier trajectory is re-simulated. Each body has its link/frame graph; independent bodies share no state group. For made frames, member weights determine share; a told frame calls the caller at the requested second and validates its rotation.
- Clearance pruning: Reviewed and inapplicable. No collision pair/broadphase query is performed; fluid/field laws sample only solid faces needed for immersion/volume within the declared body.
- Continuous clearance: Reviewed and applied to variation/change limits. `IVariationBound`, `IChangeBound`, `IEnclosure` bound force/moment changes across states/times using interval arithmetic and `over` bounds; frames with no rate bound return Infinity, and unreadable laws are left out with findings rather than bounded falsely.
- Geometric refinement: Reviewed and applied to interval/state bounds. `read` evaluates direct laws at the requested state; `size`/`most` split at knots and bound active intervals; when a bound is missing or cannot certify, bridge bounds become Infinity and callers receive undecided findings. `release` recomposes remaining law lists deterministically.
- Approximation: Reviewed and applied with stated reduction terms. Fluid force at eight points misses displaced volume by stated bounds; a field's centre and central pull use supplied volume/centre; orientation changes use bounded angle/axis changes with doubled size for exact axis turnover; tie slack/fluid entry/outline discontinuities are accounted as finite rest or unbounded cases. Two distinct wave/inverse readings add their residual; assumptions for unstated drag/mass/settling are flagged.
- Total cost: Reviewed and applied. Body links/solids are prepared once per request; shared frame readers and wave frames avoid per-law duplication. `read` evaluates only laws active at the state/second, with reusable scratch, and `release` rebuilds only affected dependency tails rather than recomputing unaffected laws. Each push/told-frame call happens on demand.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns prepared law nodes, frame readers, caches and scratch for the request; no state survives after it is dropped. Frames, solids, wave frames and internal influence bounds are shared by identity within the preparation; `release(statement)` removes only that statement's pushes/laws and recomputes affected tails, leaving immutable shared data intact. A new preparation after edit/undo builds fresh nodes and findings; no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameMade.undecided

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFrameMade.undecided` is the optional caller callback invoked by `src/internal/influence/prepareMade.ts#prepareMade` when a frame rule cannot name a single frame at a second. It receives the second and Geometry's `FrameDoubt`; Physics passes the doubt through, and the caller may assume a frame. If absent, the rule's doubt remains as a request finding unless the rule always names a frame. Values are supplied by the frame evaluator; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is called only when the frame rule returns a non-null doubt at a read second; a rule that always names a frame never invokes it.
- Animation separation: Reviewed and applied. The callback reports a geometric doubt; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated by invocation.
- Relative-frame coupling: Reviewed and inapplicable. It concerns one made frame at a second, not a coupled carrier group.
- Clearance pruning: Reviewed and inapplicable. No collision pair query occurs.
- Continuous clearance: Reviewed and inapplicable. It labels a discrete doubt at one second.
- Geometric refinement: Reviewed and inapplicable. No solver rounds are run by this callback contract.
- Approximation: Reviewed and applied. A nonzero doubt indicates the rule's assumed frame is not certified; the callback receives the reason so the caller can decide to assume it. If no callback is supplied, absence is recorded as a finding rather than silently assumed.
- Total cost: Reviewed and applied. At most one invocation per made-frame read that produces a doubt; no allocation beyond the doubt record.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and synchronous; Physics stores no invocation history and keeps no cache across reads.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IFrameTold.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IFrameTold.read` is the caller callback called by the frame reader (`src/internal/influence/prepareFrameReader.ts#prepareFrameReader`) at a requested second to write 18 world numbers: place, 9 rotation entries row by row, speed and turning speed. Physics validates the 3x3 rotation is right-handed orthonormal and throws `RangeError` otherwise; out-of-range rotation is reported as a finding. All state comes from the caller's callback; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is invoked once per told frame read needed by a law/limit at that second; a still-frame or unchanged other-frame path does not call it. Writes go into the supplied output array.
- Animation separation: Reviewed and applied. The callback supplies a prescribed moving frame's state; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated by invocation.
- Relative-frame coupling: Reviewed and inapplicable. It supplies the full world frame of one object; Physics cancels common motion where requested by law contracts rather than re-simulating carriers.
- Clearance pruning: Reviewed and inapplicable. No collision pair queries occur.
- Continuous clearance: Reviewed and applied to validation. A told frame carries no rate bound by contract, so related variation/change bounds are Infinity between knots; continuous clearance over time using such a frame is reported unchecked unless a bound/enclosure is supplied elsewhere.
- Geometric refinement: Reviewed and inapplicable. No root refinement runs; the callback writes an exact supplied frame at one second.
- Approximation: Reviewed and applied. Rotation matrices are checked for right-handed orthonormality within tolerance; invalid rotations throw a RangeError instead of being accepted as an approximate frame. Infinitesimal differences or missing rates are reported as unbounded, not approximated.
- Total cost: Reviewed and applied. At most one callback per distinct told frame and queried second per read; the 18-number output is reused scratch, and no hierarchy is built.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned; Physics calls it synchronously with a reusable output buffer and retains no frame values across calls unless the request itself caches a per-second result (which is still request-scoped). An edited callback or state is seen on the next request; no global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPush.read` is the caller callback stored with a prepared push: given a state, it writes impulse and moment about the root origin, in newton seconds and newton metre seconds. `src/internal/influence/createReader.ts#createReader` collects it into the reader's push list and invokes it only when a push acts at the requested second; the caller owns the law values, Physics owns assembly and bounds. No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback runs only for pushes whose stated second matches the read, and its two-vector scratch output is reused across calls; no push read occurs for a free or no-push body.
- Animation separation: Reviewed and applied. It returns an impulse law at a discrete second; no dynamics simulation starts, no authored pose is overridden and no supplied curve, timing or attachment is mutated by invocation.
- Relative-frame coupling: Reviewed and inapplicable. An impulse acts on one body/root state; other bodies' motion is not re-simulated.
- Clearance pruning: Reviewed and inapplicable. No spatial query occurs.
- Continuous clearance: Reviewed and inapplicable. A push is instantaneous at one second; only its variation across nearby states matters for variation bounds.
- Geometric refinement: Reviewed and inapplicable. No solver rounds run in the callback.
- Approximation: Reviewed and applied through `varies`/`enclosure` bounds: if the callback has no state-variation bound, the push uncertainty is treated as unbounded/undecided rather than approximated; equal state returns exact supplied values.
- Total cost: Reviewed and applied. At most one callback invocation per read of a push second; pushes are pre-grouped by second in the reader, avoiding scans of all pushes for every state evaluation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and retains no state from Physics; its output is copied into the reader's scratch and not stored beyond the read. No cache exists between requests.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.varies

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPush.varies` is the optional caller callback bounding how far a push's impulse and moment differ between a state and any state within `apart` (place/turn/speed/turning differences), in newton seconds and moment units about each root origin. `prepareInfluence` uses it to bound push variation and gap over intervals; absent means unbounded. Caller supplies the bound; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is invoked only when a law/push needs a state-variation bound over an interval; a constant or absent push skips it. Output is a wrench-size pair used without evaluating full force curves.
- Animation separation: Reviewed and applied. The callback supplies a bound only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Bounds apply to one push's world wrench, not a coupled carrier group.
- Clearance pruning: Reviewed and inapplicable. No spatial pair query occurs.
- Continuous clearance: Reviewed and applied to pushing variation: for equal states the bound is zero; intervals with absent callback return Infinity, which propagates to undecided clearance/flight estimates rather than a false tight bound.
- Geometric refinement: Reviewed and inapplicable. No subdivision/root search runs inside the callback.
- Approximation: Reviewed and applied. The callback's returned wrench sizes are outward bounds; an unknown/absent bound is represented by Infinity, and axes that can turn over contribute twice their size as stated in the contract. No interpolation is inferred.
- Total cost: Reviewed and applied. Called once per push/state query that needs variation, with no allocation beyond a two-number result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and read on demand; Physics does not cache its result across states/intervals because it may depend on `state` and `apart`. No global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.IPush.enclosure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`IPush.enclosure` is the optional fallback callback bounding a push's force/moment magnitude when direction or frame origin can jump but lever and size are bounded; it receives state and `apart` and returns a wrench size. `src/internal/influence/createReader.ts` uses it for pushes whose full variation cannot be bounded, counting the whole load in the remainder. Caller supplies bound; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The callback is invoked only for pushes needing an enclosure fallback (e.g., laws with jumping direction/frame origin) during gap/variation construction; otherwise not called.
- Animation separation: Reviewed and applied. Supplies a numerical bound only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Bounds one push wrench; no coupled group is formed.
- Clearance pruning: Reviewed and inapplicable. No spatial query occurs.
- Continuous clearance: Reviewed and applied as fallback bound: missing enclosure leaves bounds infinite and callers receive undecided findings; finite enclosure allows proofs to continue while preserving conservative remainder size.
- Geometric refinement: Reviewed and inapplicable. No root solving inside callback.
- Approximation: Reviewed and applied. Enclosure counts full push magnitude including direction/lever uncertainty, so while looser than exact variation it remains an outward bound; missing bound is Infinity, not assumed zero.
- Total cost: Reviewed and applied. Called at most once per push and state/apart query where enclosure is requested; constant output size and no allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback is caller-owned and evaluated on demand; Physics does not retain its result across different `state`/`apart` inputs. No global cache exists.

- satisfied: true
