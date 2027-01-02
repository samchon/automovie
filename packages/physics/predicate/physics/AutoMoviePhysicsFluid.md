# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.validateFeatures

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`validateFeatures` forwards `props` directly to `src/internal/fluid-features/validateFluidFeatures.ts#validateFluidFeatures`. It validates each supplied fluid domain via `src/internal/fluid-validation/validateFluidDomain.ts#validateFluidDomain`, checks feature environment ownership, basin space resolution, rim boundary references, and for sound domains in spaces stating a volume via `@automovie/geometry`'s `AutoMovieGeometryBuiltSpaceObservationOperations.builtSpaceStatesVolume`, checks bed points with `src/internal/fluid-features/strayCell.ts#strayCell`.

Physics owns shallow-water domain validation and feature binding checks; Geometry owns built-space volume predicates. No branch names a subject or constructs animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Bed containment via `strayCell` is skipped whenever the basin space is unresolved, states no volume, or the referenced domain failed validation, and stops at the first stray bed cell.
- Animation separation: Reviewed and applied. Pure static validation over declared domains and environment metadata; zero dynamics steps run and zero animation curves, timings or attachments are mutated.
- Relative-frame coupling: Reviewed and inapplicable. Validates static environment bindings without coupled motion frames.
- Clearance pruning: Reviewed and inapplicable. No solid clearance pair broadphase or narrowphase executes; only static basin volume containment is checked on declared bed cells.
- Continuous clearance: Reviewed and inapplicable. No time interval or moving surfaces are queried.
- Geometric refinement: Reviewed and inapplicable. No iterative root refinement or bisection runs.
- Approximation: Reviewed and inapplicable. Exact map lookups and exact space containment checks over supplied bed points without interpolation.
- Total cost: Reviewed and applied. Lookup maps for spaces, boundaries and domains are built once in O(|spaces| + |boundaries| + |domains|), avoiding repeated linear scans per feature; each domain is validated once and `strayCell` exits on the first violation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct one-shot validation over caller-supplied declarations allocates only request-scoped maps and collector items, retains no global cache, and reflects any edit or undo identically on the next call.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.courantNumber

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`courantNumber` delegates to `src/internal/fluid-courant/fluidCourantNumber.ts#fluidCourantNumber`, computing the gravity-wave Courant number `dt * sqrt(g * H) * sqrt(1/dx^2 + 1/dz^2)` from `domain.solver` and `domain.grid` using `@automovie/geometry` binary64 exponent scaling (`powBinary64` and `AutoMovieGeometryMath.hypot`) for extreme operand scales.

Physics owns the shallow-water stability measure. All inputs come from the caller's domain declaration with no subject-specific branches and no animation interaction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Performs one closed-form scalar evaluation over five domain scalars with zero allocations and zero solver steps.
- Animation separation: Reviewed and applied. Pure scalar arithmetic with zero simulation starts, pose overrides or mutations.
- Relative-frame coupling: Reviewed and inapplicable. Scalar stability metric for one domain grid.
- Clearance pruning: Reviewed and inapplicable. No spatial pairs or collision checks.
- Continuous clearance: Reviewed and inapplicable. No interval or surface clearance check.
- Geometric refinement: Reviewed and inapplicable. Direct closed-form algebraic formula.
- Approximation: Reviewed and applied. Operands in `[2^-128, 2^128]` evaluate directly without intermediate overflow; extreme operands factor out binary exponents via `src/internal/fluid-courant/binaryExponent.ts#binaryExponent` and restore the scale in two powers to preserve subnormal precision.
- Total cost: Reviewed and applied. O(1) arithmetic operations and zero heap allocations; normal-range domains skip binary-exponent decomposition entirely.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1) calculation requires no preparation or state retention. Every call reads the current `domain.solver` and `domain.grid` fields directly, so edits and undo take effect immediately.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.digest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`digest` delegates to `src/internal/fluid-digest/fluidStateDigest.ts#fluidStateDigest`, hashing the binary64 representation of `state.step`, `state.depth`, `state.velocityX`, `state.velocityZ`, and the four volume ledgers via `src/internal/counter-random/hashFnv1a32Float64.ts#hashFnv1a32Float64`.

Physics owns the deterministic state checksum for shallow-water states. No subject-specific branch exists and no animation data is read or mutated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Reads only the numeric arrays and scalar ledgers of the supplied state in one streaming pass.
- Animation separation: Reviewed and applied. Pure read-only hash over an existing fluid state with zero dynamics execution or mutation.
- Relative-frame coupling: Reviewed and inapplicable. Single state checksum with no moving frames.
- Clearance pruning: Reviewed and inapplicable. No spatial queries or pair checks.
- Continuous clearance: Reviewed and inapplicable. Single state snapshot.
- Geometric refinement: Reviewed and inapplicable. No iterative solver or refinement.
- Approximation: Reviewed and inapplicable. Exact IEEE-754 little-endian byte hashing of every binary64 value.
- Total cost: Reviewed and applied. Single linear pass O(n + f) over n cell depths and f face velocities with constant working scratch, avoiding serialization to JSON or temporary flat copies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct linear streaming hash requires no retained state or global cache. Caller edits to any state entry immediately change the returned checksum.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.stepAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`stepAt` delegates to `src/internal/fluid-solver/fluidDomainStep.ts#fluidDomainStep`, mapping a caller-supplied shot second `time` onto the domain's fixed step duration `domain.solver.fixedStepDuration`, clamping negative times to zero and snapping exact binary64 step multiples within one rounding ULP.

Physics owns the domain's fixed-clock step index mapping. No subject-specific branch or animation mutation exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Computes one scalar quotient and rounding check with zero allocations and zero solver steps.
- Animation separation: Reviewed and applied. Pure clock arithmetic with zero simulation execution or mutation.
- Relative-frame coupling: Reviewed and inapplicable. Scalar clock conversion for one domain.
- Clearance pruning: Reviewed and inapplicable. No spatial queries.
- Continuous clearance: Reviewed and inapplicable. Single scalar timestamp conversion.
- Geometric refinement: Reviewed and inapplicable. Closed-form arithmetic.
- Approximation: Reviewed and applied. Uses `Number.EPSILON * Math.max(elapsed, nearest * dt)` to recover exact integer step multiples without arbitrary time epsilons.
- Total cost: Reviewed and applied. O(1) operations and zero heap allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1) arithmetic requires no preparation, caching or retained state; edits to `fixedStepDuration` or `time` are reflected immediately.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.simulate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`simulate` delegates to `src/internal/fluid-solver/simulateFluidDomain.ts#simulateFluidDomain`, advancing a caller-admitted shallow-water domain from step zero to `Math.min(Math.floor(step), domain.solver.maxSteps)` using `src/internal/fluid-solver/advanceFluidReplay.ts#advanceFluidReplay` and returning a fresh `IAutoMovieFluidState`.

Physics owns explicit shallow-water domain stepping as a non-animation effect calculation. All grid, bed, depth and solver parameters come from the caller's domain with no subject-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Step zero short-circuits before allocating replay typed arrays or advancing any step; positive steps stop at `asked` or the last non-overflowing step `reached`.
- Animation separation: Reviewed and applied to the explicit non-animation fluid operation. Advances only the caller-requested shallow-water domain without overriding authored animation poses, curves, timings or attachments.
- Relative-frame coupling: Reviewed and inapplicable. Single static-grid fluid domain without coupled rigid carriers.
- Clearance pruning: Reviewed and inapplicable. Solid cells are checked directly by grid index without broadphase/narrowphase collision queries.
- Continuous clearance: Reviewed and inapplicable. Explicit fixed-step grid update without continuous surface clearance proofs.
- Geometric refinement: Reviewed and inapplicable. Explicit fixed-step finite-volume update without bisection or root refinement.
- Approximation: Reviewed and applied. Uses fixed-step Arakawa C-grid upwind continuity with per-donor positivity limiting and exact volume ledger accounting; on numeric overflow, cleanly replays up to the last valid step `reached`.
- Total cost: Reviewed and applied. Allocates one working state of size `n + f` floats without retaining a history ring buffer, costing O(s * (n + f)) for s steps on n cells and f faces; callers needing repeated seeks use `replay` or `prepare`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct one-shot stepping is justified when a single step is queried without retaining history; callers performing multiple seeks use `replay` or `prepare`. No global state is retained and the returned state arrays are caller-owned, so edits and undo immediately match fresh evaluations.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sample` delegates to `src/internal/fluid-solver/sampleFluidDomain.ts#sampleFluidDomain`, converting `time` via `src/internal/fluid-solver/fluidDomainStep.ts#fluidDomainStep` and evaluating that single step via `src/internal/fluid-solver/simulateFluidDomain.ts#simulateFluidDomain`.

Physics owns explicit non-animation fluid domain sampling. All parameters derive from the supplied domain and time with no subject-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Evaluates only up to the step mapped from `time` and performs zero replay-history retention; times mapping to step zero skip all solver steps.
- Animation separation: Reviewed and applied to the explicit non-animation fluid operation. Runs no animation-generation simulation and mutates no supplied curves, timings or attachments.
- Relative-frame coupling: Reviewed and inapplicable. Single fluid domain sample.
- Clearance pruning: Reviewed and inapplicable. No spatial pair clearance queries.
- Continuous clearance: Reviewed and inapplicable. Single requested time sample.
- Geometric refinement: Reviewed and inapplicable. Fixed-step grid advance without iterative root refinement.
- Approximation: Reviewed and applied. Exact clock-to-step snapping via `fluidDomainStep` followed by exact fixed-step evaluation without inter-step interpolation.
- Total cost: Reviewed and applied. O(s * (n + f)) with single-state working buffers and zero history storage; repeated queries belong to `replay` or `prepare`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Single-time sampling retains no history or cache; every call reads the caller's current domain directly and returns fresh caller-owned state arrays.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.replay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`replay` delegates to `src/internal/fluid-solver/prepareFluidDomainReplay.ts#prepareFluidDomainReplay`, which prepares `src/internal/fluid-solver/prepareFluidReader.ts#prepareFluidReader` with the caller's `domain` and optional `history` policy and copies each requested step with `src/internal/fluid-solver/copyFluidState.ts#copyFluidState`.

Physics owns explicit non-animation shallow-water replay preparation. All grid, solver and history bounds are caller-supplied with no subject-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Steps are computed lazily only up to the furthest requested step; step zero and previously retained steps require zero solver advancement.
- Animation separation: Reviewed and applied to the explicit non-animation fluid operation. Advances only the bound shallow-water domain on demand and never overrides or mutates authored animation curves, poses, timings or attachments.
- Relative-frame coupling: Reviewed and inapplicable. Single static-grid domain replay.
- Clearance pruning: Reviewed and inapplicable. No solid pair broadphase or narrowphase checks.
- Continuous clearance: Reviewed and inapplicable. Discrete fixed-step replay queries.
- Geometric refinement: Reviewed and inapplicable. Explicit fixed-step updates without bisection.
- Approximation: Reviewed and applied. Returns bit-identical `IAutoMovieFluidState` for every reachable step `0..last`, whether served from full history or replayed from checkpoints, with no interpolation across steps.
- Total cost: Reviewed and applied. Within the 64 MiB `STEP_HISTORY_BYTES` budget, each step `0..s` executes at most once across arbitrary forward, reverse and repeated seeks (saving O(s) replay per seek compared to stateless `simulate`); beyond the byte budget, checkpointed `prepareStepStore` bounds memory while preserving exact results.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation snapshots the domain and initializes the request-scoped step store once before the first read. Subsequent forward, backward and repeated step reads reuse retained states or checkpoints without global caches, and `copyFluidState` returns fresh arrays so caller mutations cannot corrupt the replay.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.drops

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`drops` delegates to `src/internal/fluid-drops/sampleFluidDrops.ts#sampleFluidDrops`, which binds `src/internal/fluid-drops/prepareFluidDrops.ts#prepareFluidDrops` for `props.domain` and evaluates living drops at `props.state` in emitter declaration order.

Physics owns explicit non-animation fluid drop sampling over a solved shallow-water state. All emitter parameters and solved depths are supplied by the caller with no subject-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Samples only emitters whose window overlaps `props.state.time` and only living drops whose birth plus lifetime covers the current state time; zero shallow-water steps run.
- Animation separation: Reviewed and applied. Reads an already solved fluid state to evaluate deterministic ballistic drops without running animation simulation or mutating supplied animation data.
- Relative-frame coupling: Reviewed and applied. Drops read emitter cell depth from the single supplied fluid state and exert zero back-reaction on the fluid or any carrier.
- Clearance pruning: Reviewed and inapplicable. No solid collision broadphase or narrowphase executes.
- Continuous clearance: Reviewed and inapplicable. Point-in-time drop sampling.
- Geometric refinement: Reviewed and inapplicable. Closed-form deterministic drop evaluation per living particle.
- Approximation: Reviewed and applied. Evaluates deterministic ballistic trajectories directly from emitter launch parameters and solved cell depth without interpolation across steps.
- Total cost: Reviewed and applied. O(e + k) for e emitters and k living drops at the queried state, skipping expired drops and running zero fluid solver steps.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct one-shot drop sampling over a single solved state retains no state or global cache; callers sampling many times reuse prepared emitter bindings via `prepareDrops` or `prepare`.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.surface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`surface` delegates to `src/internal/fluid-surface/fluidSurfaceGeometry.ts#fluidSurfaceGeometry`, which prepares the lattice via `src/internal/fluid-surface/prepareFluidSurfaceGeometry.ts#prepareFluidSurfaceGeometry` for `props.domain` and meshes `props.state`.

Physics owns deriving the drawable free-surface mesh and flow field from a solved shallow-water state. All grid geometry and depths come from the caller with no subject-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Emits triangles only for wet non-solid cells in `props.state` and performs zero fluid solver steps.
- Animation separation: Reviewed and applied. Pure geometric surface extraction from an already solved fluid state; zero dynamics stepping and zero animation mutation.
- Relative-frame coupling: Reviewed and inapplicable. Static grid coordinates for one fluid domain.
- Clearance pruning: Reviewed and inapplicable. No collision or clearance pair queries.
- Continuous clearance: Reviewed and inapplicable. Single-state surface mesh extraction.
- Geometric refinement: Reviewed and inapplicable. Direct vertex height and normal computation on the declared grid.
- Approximation: Reviewed and applied. Vertex heights and flow vectors are computed directly from the supplied cell depths and face velocities without iterative fitting.
- Total cost: Reviewed and applied. O(n) in the n grid cells with a single pass to emit wet-cell geometry; callers meshing multiple states of one domain reuse the prepared lattice via `prepareSurface`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One-shot meshing builds the lattice and surface for a single state without retaining global caches; repeated reads over one domain use `prepareSurface` or `prepare`.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.validate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`validate` delegates to `src/internal/fluid-validation/validateFluidDomain.ts#validateFluidDomain`, validating grid dimensions, cell spacing, solver scalars, design-depth Courant stability via `src/internal/fluid-courant/fluidCourantNumber.ts#fluidCourantNumber`, per-cell array lengths and depth bounds, and source, drain and emitter declarations.

Physics owns shallow-water domain contract validation. All checks derive solely from `props.domain` with no subject-specific branches and no animation interaction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Skips Courant computation when prerequisite positive scalar checks fail, and allocates zero solver grids or surface buffers.
- Animation separation: Reviewed and applied. Pure static validation with zero simulation starts and zero mutations of supplied inputs.
- Relative-frame coupling: Reviewed and inapplicable. Single domain declaration check.
- Clearance pruning: Reviewed and inapplicable. No spatial pair queries.
- Continuous clearance: Reviewed and inapplicable. Static validation without time intervals.
- Geometric refinement: Reviewed and inapplicable. Closed-form range and length checks.
- Approximation: Reviewed and applied. Uses `fluidCourantNumber` with overflow-safe binary64 scaling and exact range validation via `@automovie/geometry`'s `AutoMovieGeometryValidationDiagnosticsOperations.validateRange`.
- Total cost: Reviewed and applied. Single linear pass O(n + |sources| + |drains| + |emitters|) using O(1) per-cell checks and request-scoped duplicate-id sets, avoiding any solver allocation on invalid domains.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless direct validation allocates only the violation collector and local ID sets per call, retains no global cache, and reflects any edit or undo immediately.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.initial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`initial` forwards the authoritative fluid domain to `src/internal/fluid-solver/simulateFluidDomain.ts#simulateFluidDomain` at step zero. It returns the authored depths, faces at rest, the volume of the depths and three empty ledgers. Every field comes from `domain.id`, `domain.grid`, `domain.depth` and the fixed clock, so any admitted basin is read alike and no branch names a subject.

Physics owns the shallow-water state and its ledger initialization; Geometry owns the basin shape and Kinematics owns its schedule. The operation reads the initial state only and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. At step zero `simulateFluidDomain` returns before constructing a replay buffer, so no solver step runs and no working grids are allocated; only the initial depth and face arrays and volume sum are produced.
- Animation separation: Reviewed and applied. The authored rest state is copied directly; no dynamics simulation step starts, no pose or authored motion is overridden, and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One domain is read and no other body or frame reacts.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Geometric refinement: Reviewed and inapplicable. There are no refinement rounds.
- Approximation: Reviewed and inapplicable. Depths are copied exactly and the volume is one binary64 sum over cells in the order used by `src/internal/fluid-solver/measureFluidVolume.ts#measureFluidVolume`; no interpolation or fitting occurs.
- Total cost: Reviewed and applied. For n cells and f faces the call copies n depths, sums them once and fills f zeros; a replay binding for the same step would additionally allocate and copy working and retained states of size 2n + 2f before copying the answer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because one initial state is asked once; later steps belong to `replay` and `prepare`. The returned arrays are owned by the caller, nothing is retained and no cache exists, so an edited domain or its undo is read from its current values.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareDrops

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareDrops` accepts either a domain or an already prepared feature. For a feature it returns its existing `dropsAt` reader; for a domain it binds `src/internal/fluid-features/prepareDropsAt.ts#prepareDropsAt`. The reader answers living drops at a domain-clock second, clamping seconds before the begin or behind the last solvable step to the nearest step and reporting a `range` finding. Emitters, depths and clock are the caller's; no branch names a basin or emitter.

Physics owns shallow-water dynamics and drop motion; Geometry owns basin shape and the caller owns the domain schedule. The operation prepares one non-animation drop reader and constructs no animation curves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A domain copy is made at binding so a later edit cannot mix source and bed data. Only the depth of each distinct emitter cell at each needed step is retained; without emitters no depth table is kept, and a supplied prepared feature reuses its existing domain snapshot, emitter history and solved steps.
- Animation separation: Reviewed and applied to the explicit non-animation fluid operation. The reader advances shallow-water steps only on demand for the requested domain clock; it runs no animation-generation simulation, overrides no authored pose, and mutates no supplied curve, timing or attachment on success or failure.
- Relative-frame coupling: Reviewed and applied. Drops take depth from the fluid and give no momentum back: one fluid group of one domain and one independent particle group for each living drop. No relative-frame carrier is re-simulated.
- Clearance pruning: Reviewed and inapplicable. Drops meet no solids, boxes, triangles or winding queries here.
- Continuous clearance: Reviewed and inapplicable. Drop positions are read at one instant and no surface pair clearance is asserted.
- Geometric refinement: Reviewed and inapplicable. The fluid uses explicit fixed steps; no bisection or root refinement runs in this reader.
- Approximation: Reviewed and applied. Every needed step is solved exactly to its fixed-step law; no depth is interpolated across steps, and a drop starts from the depth of the step holding its birth. Out-of-range seconds are clamped to the nearest solved step with a finding rather than extrapolated.
- Total cost: Reviewed and applied. For e emitter cells, n cells, f faces and furthest step s, the reader takes at most s solver steps and retains at most e(s+1) depths; retaining whole states would need (n+f+4)(s+1) numbers. A read performs one lookup per living drop. When the depth table budget is exceeded, checkpointed replay bounds memory and may repeat earlier steps; each step runs at most once within the retained table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Emitters and their cells are bound once; `src/internal/fluid-features/prepareEmitterDepths.ts` and `prepareBirthDepths.ts` solve each needed step once and reuse its stored depth table on backward seeks and repeated seconds. When a clock exceeds the history budget, checkpoint preparation bounds memory and `prepareBirthDepths` reuses evicted buffers. A supplied prepared feature shares its existing reader and snapshot, while a domain input owns a copy so edits cannot change an already bound reader. Each bound reader owns its tables; there is no global cache, and findings are recomputed for each read from the reached step.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurface` delegates to `src/internal/fluid-surface/prepareFluidSurfaceGeometry.ts#prepareFluidSurfaceGeometry`, precomputing the invariant grid lattice via `src/internal/fluid-surface/prepareFluidSurfaceGrid.ts#prepareFluidSurfaceGrid` once and returning a reader that checks domain identity via `assertFluidSurfaceDomain` before meshing each state with `sampleFluidSurfaceGrid`.

Physics owns preparing and extracting free-surface meshes for shallow-water states. No subject-specific branch or animation mutation exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Lattice coordinates and bed geometry are prepared once at binding; each read processes only the supplied state's depths and velocities without rebuilding grid metadata or running solver steps.
- Animation separation: Reviewed and applied. Pure geometric surface builder over caller-supplied fluid states; zero simulation starts and zero animation mutations.
- Relative-frame coupling: Reviewed and inapplicable. Single static fluid lattice.
- Clearance pruning: Reviewed and inapplicable. No solid clearance pair checks.
- Continuous clearance: Reviewed and inapplicable. Per-state mesh sampling.
- Geometric refinement: Reviewed and inapplicable. Direct vertex height and normal evaluation on the precomputed grid.
- Approximation: Reviewed and applied. Exact grid vertex heights from cell depths and bed elevations with no iterative fitting.
- Total cost: Reviewed and applied. For k surface reads over an n-cell grid, grid preparation runs once in O(n) instead of k times, saving k - 1 lattice rebuilds compared to repeated `surface` calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Invariant lattice metadata is computed once per `prepareSurface` call and reused across arbitrary state reads and seek orders with zero rebuilds. State is strictly closure-scoped with no global cache.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` delegates to `src/internal/fluid-features/prepareFluidFeature.ts#prepareFluidFeature`, validating the domain grid and binding, cloning `props`, preparing the surface lattice and domain reader, and returning a time-indexed frame reader with an attached `dropsAt` reader.

Physics owns explicit non-animation shallow-water feature preparation and playback reading. All behavior derives from `props.feature`, `props.domain` and `history` with no subject-specific branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Static features evaluate step zero once and freeze the frame without creating a replay reader; simulated features solve steps lazily only up to requested times and build surface meshes only for actually read steps.
- Animation separation: Reviewed and applied to the explicit non-animation fluid feature. Advances only the bound shallow-water domain on demand and never overrides or mutates authored animation curves, poses, timings or attachments.
- Relative-frame coupling: Reviewed and applied. Emitter drops read depths from the single bound fluid domain without back-reacting on the fluid or any carrier.
- Clearance pruning: Reviewed and inapplicable. Solid cells are indexed directly on the lattice with no broadphase/narrowphase pair queries.
- Continuous clearance: Reviewed and inapplicable. Reads map shot seconds to discrete fixed steps.
- Geometric refinement: Reviewed and inapplicable. Explicit fixed-step grid advance without bisection.
- Approximation: Reviewed and applied. Each shot second maps via `fluidDomainStep` to an exact fixed step without inter-step depth interpolation, and steps past the last reachable step reuse that frozen terminal frame.
- Total cost: Reviewed and applied. Shares frozen immutable frames across repeated reads of the same step within the `STEP_HISTORY_BYTES` budget, evicts oldest entries when the byte budget would be exceeded, and reuses the single prepared surface lattice and birth-depth table instead of re-simulating or re-meshing per seek.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareFluidFeature` clones the input once, binds the surface lattice, emitter slots, and step reader once before reads, and caches frozen frames inside the closure-scoped `kept` map with FIFO byte-budget eviction. Arbitrary seeks and repeated reads share immutable frozen state, surface and drop objects without global caches or re-preparation.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.domainBudget

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`domainBudget` delegates to `src/internal/fluid-budget/fluidDomainBudget.ts#fluidDomainBudget`, computing cell count, face count, eight-byte state payload size, `maxSteps`, worst-case cell updates, emitter `dropCap`, and `courant` via `src/internal/fluid-courant/fluidCourantNumber.ts#fluidCourantNumber`.

Physics owns reporting shallow-water storage and step budgets from a caller's domain declaration. No subject-specific branch or animation interaction exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Computes closed-form counts from grid dimensions and one pass over `domain.emitters` without allocating solver grids or running solver steps.
- Animation separation: Reviewed and applied. Pure metadata budget calculation with zero simulation execution or mutation.
- Relative-frame coupling: Reviewed and inapplicable. Single domain budget query.
- Clearance pruning: Reviewed and inapplicable. No spatial pair queries.
- Continuous clearance: Reviewed and inapplicable. Static metadata query.
- Geometric refinement: Reviewed and inapplicable. Closed-form arithmetic.
- Approximation: Reviewed and applied. Uses exact integer arithmetic for cell, face and byte counts, `Math.ceil(rate * lifetime)` per emitter for `dropCap`, and overflow-safe `fluidCourantNumber` for `courant`.
- Total cost: Reviewed and applied. O(1 + |emitters|) arithmetic operations with one small result object and zero solver allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1 + |emitters|) evaluation requires no preparation or retained cache; any edit or undo to grid, solver or emitters is reflected immediately.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.surfaceVertexCount

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`surfaceVertexCount` delegates to `src/internal/fluid-surface/fluidSurfaceVertexCount.ts#fluidSurfaceVertexCount`, returning `(grid.columns + 1) * (grid.rows + 1)` from the caller's `IAutoMovieFluidGrid`.

Physics owns the fluid surface lattice sizing formula. No subject-specific branch or animation interaction exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Evaluates one multiplication of two incremented grid dimensions with zero allocations.
- Animation separation: Reviewed and applied. Pure scalar arithmetic with zero simulation execution or mutation.
- Relative-frame coupling: Reviewed and inapplicable. Single grid dimension calculation.
- Clearance pruning: Reviewed and inapplicable. No spatial queries.
- Continuous clearance: Reviewed and inapplicable. Static grid count.
- Geometric refinement: Reviewed and inapplicable. Closed-form integer product.
- Approximation: Reviewed and inapplicable. Exact integer formula `(columns + 1) * (rows + 1)`.
- Total cost: Reviewed and applied. O(1) arithmetic operations and zero heap allocations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct O(1) arithmetic requires no preparation or caching; edits to `grid.columns` or `grid.rows` are reflected immediately.

- satisfied: true
