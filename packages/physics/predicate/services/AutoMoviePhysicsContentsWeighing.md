# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare empty, partly filled and fully filled links against independently combined mass properties, including callback order after a fill change.

`@automovie/physics` owns updating link masses, centres of mass, and inertia tensors on a resolved rig for vessel rooms whose fill shares vary with coordinates (`src/services/AutoMoviePhysicsContentsWeighing.ts#weigh`, delegating to `src/internal/contents-weighing/fillLink.ts` and `findChannel.ts`, Goldstein Ch. 5 parallel-axis theorem). Every calculation traces directly to `rig`, `masses`, and `read`, returning `masses` unchanged by reference when no link has `contents`, subtracting rest contents from stated masses and adding current interpolated contents for filled links so balance, impact, and simulation agree. It serves arbitrary multi-link vessels, clamped shares, assumed vs stated masses, and length/mass rescalings without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsContentsWeighing.test.ts` passed (`8/8`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `AutoMoviePhysicsContentsWeighing.ts` and `fillLink.ts` (`8/8` passed in `src/services/AutoMoviePhysicsContentsWeighing.test.ts`): returns `masses` unchanged in O(L) with 0 allocations when no link has `contents`, indexes only content-bearing links in `filled` (no `.map` over all rig links), shares one `load = new Float64Array(10)` across all filled links and one `atRest` closure per link, skips `addRoom` subtraction/addition completely when `from === to` (`return changed ? massOf(load, whole.mass) : whole`), deduplicates shared coordinate reads via a request-scoped `readCache` whenever `channelRefs > 1` (`0` `Map` allocation when `channelRefs <= 1`), and lazily indexes `rig.coordinates` inside `findChannel` only when a room uses a channel.
- Physical response: Reviewed and applied; exact closed-form parallel-axis mass and inertia composition with 0 simulation starts.
- Coupling: Reviewed and inapplicable; per-link rigid mass aggregation (0 coupled solver groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant link weighing.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; linear interpolation between adjacent fill rows located by `O(log R)` binary search with clamped endpoints, cancelling floating-point subtraction noise below `ROUNDING = 16 * Number.EPSILON` of `whole.mass`, and matching independent parallel-axis arithmetic to `1e-12` across `sL = 2.5, sM = 1.8`.
- Total cost: Reviewed and applied (`8/8` passed): `O(L)` with 0 allocations on content-free rigs and `O(L + C + R_filled * log(rows))` on content-bearing rigs with shared `Float64Array(10)`, `from === to` short-circuit, and request-scoped coordinate deduplication (`visits === count` and `readCalls === 1` guarded at `N = 4, 8`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`weigh` shares one lazy `findChannel(rig)` map, one `Float64Array(10)` scratch, and one request-scoped `readCache` (only when `channelRefs > 1`) across all filled links in a request so `rig.coordinates` is indexed at most once (`visits === count` at `N = 4, 8` and `0` when rooms have no channels), shared channels read once (`readCalls === 1` at `N = 4, 8`), and unchanged link mass objects stay intact by reference (`masses` itself when no link holds contents). Direct per-request preparation is justified by the stateless one-shot `weigh(props)` public contract without introducing a global cache, and `src/services/AutoMoviePhysicsContentsWeighing.test.ts` (`8/8`) verifies `deduplicates shared coordinate reads across filled links and restores masses after edits` against fresh `structuredClone` inputs.

- satisfied: false

# src/services/AutoMoviePhysicsContentsWeighing.ts#AutoMoviePhysicsContentsWeighing.IProps.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Count reads of repeated channels and of channel-free entries. Change one referenced value, undo it and compare callback arguments and findings with a fresh weighing.

`@automovie/physics` defines `IProps.read(coordinate) -> number` as the caller-supplied coordinate value callback invoked by `AutoMoviePhysicsContentsWeighing.weigh` (`src/services/AutoMoviePhysicsContentsWeighing.ts` line 23, wrapped with request-scoped deduplication when `channelRefs > 1` and consumed by `src/internal/contents-weighing/fillLink.ts#shareOf`). It supplies the coordinate value (metres, degrees, or share) for each resolved channel index referenced by a vessel room at the queried instant, serving arbitrary rig coordinate layouts without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsContentsWeighing.test.ts` passed (`8/8`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `AutoMoviePhysicsContentsWeighing.ts` (`8/8` passed): `read` is called 0 times when no link has `contents` or when rooms declare no `channels`, once directly when `channelRefs <= 1`, and at most once per distinct `coordinate` index across all filled rooms via request-scoped `readCache` when `channelRefs > 1` (`readCalls === 1` guarded across `4` and `8` filled links sharing one channel).
- Physical response: Reviewed and inapplicable; caller coordinate reader with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant coordinate lookup.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and inapplicable; reads exact caller coordinate values.
- Total cost: Reviewed and applied (`8/8` passed): 0 calls on content-free or channel-free rigs, 0 `Map` allocation when `channelRefs <= 1`, and `O(distinct referenced coordinates)` calls otherwise (`readCalls === 1` vs `count` uncached reads at `N = 4, 8`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`IProps.read` is invoked with resolved indices from the shared `findChannel(rig)` lookup and memoized strictly within one `weigh` request whenever `channelRefs > 1` so multiple rooms referencing the same coordinate invoke `read(coordinate)` once (`readCalls === 1` at `N = 4, 8`) with zero global caching and zero coordinate mutation. `src/services/AutoMoviePhysicsContentsWeighing.test.ts` (`8/8`) verifies `deduplicates shared coordinate reads across filled links and restores masses after edits` against fresh `structuredClone` inputs.

- satisfied: false
