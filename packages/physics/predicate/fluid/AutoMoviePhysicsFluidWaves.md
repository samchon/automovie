# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the authored Gerstner or wind-sea declaration and gravity to `src/internal/fluid-waves/prepareFluidWaves.ts#prepareFluidWaves`. On refusal it returns the still surface built by `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum` at the declared level with the kernel error. All wave parameters, level and gravity come from the caller, and no branch names a particular sea or subject.

Physics owns the deep-water wave law, admission and surface reader; Geometry and Kinematics own static spatial queries and schedules. The operation prepares a geometric water surface and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Admission stops at the first invalid wave, and the packed tables are built only after admission succeeds. A sea without horizontal displacement gets no Jacobian, and a mixed sea builds Jacobian rows only for displaced waves. Still water prepares no wave tables.
- Animation separation: Reviewed and applied. Deep-water waves follow a closed dispersion and sum law; no dynamics simulation step starts, no authored pose is overridden, and no supplied curve, timing or attachment is mutated on success or failure, including the refusal fallback to still water.
- Relative-frame coupling: Reviewed and inapplicable. Waves are a prescribed linear sum at the caller's world place and film second; no body, carrier frame or attachment interval is coupled or re-simulated.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs, broadphase visits, narrowphase queries or winding queries.
- Continuous clearance: Reviewed and inapplicable. The operation prepares a surface reader and makes no surface-pair clearance claim over time.
- Geometric refinement: Reviewed and applied to admission. The sum of nonnegative steepnesses is enclosed outward and summed exactly on the dyadic grid only when the enclosure cannot decide whether it stays below one; an unrepresentable or non-admitted wave is refused with a kernel error. Forward readers use closed form, with no bisection.
- Approximation: Reviewed and applied. The spectrum uses the declared wave count and band variances; height, displacement, slope and velocity bounds sum sinusoid coefficient magnitudes outward over all phases without relying on cancellation. The slope scale is an exact power of two read from bits, avoiding a rounded logarithm. Where a wind sea's discrete modes differ from the continuous spectrum, its error is bounded by the stated variance scaling, and refused waves fall back to the declared still level.
- Total cost: Reviewed and applied. For n waves, admission and binding pass over the waves a fixed number of times and retain about sixteen flat tables of n numbers, plus five for displaced waves. A wind sea spanning d doublings takes at most 8(n+d) density reads; a sea without displacement avoids Jacobian storage and evaluation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` admits and packs the sea once; all returned readers share the prepared tables and perform no preparation of their own. The answer depends only on the sea declaration and gravity, so an edit and its undo reproduce a fresh call. There is no global cache. A refused sea shares the single still-surface preparation with `prepareWater`'s fallback and retains no partial wave tables.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepareWater

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareWater` accepts an environment water declaration and gravity. Without `waves` it returns `prepareWaveSum(water.height, 0, 0, 0, null)`, a still surface at the declared height; with `waves` it composes `water.height + waves.level` and delegates to `prepareFluidWaves`, falling back to the still surface at `water.height` with the refusal error. Inputs are only the declared height, waves and gravity; no branch names a water body or subject.

Physics owns wave admission and the surface law; Geometry owns the water body's outline and placement. The operation prepares a surface reader and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A still water body prepares no wave table and reads no gravity; only a declared wave law is admitted and packed. The fallback surface uses the declared height rather than the refused wave level.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden, and no supplied curve, timing or attachment is mutated on success or failure.
- Relative-frame coupling: Reviewed and inapplicable. The surface is a declared world-frame law and takes nothing from moving bodies or carrier attachments.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. No pair of surfaces is compared over an interval.
- Geometric refinement: Reviewed and applied to admission through `prepareFluidWaves`; a refused wave set is reported with its kernel error and cannot be hidden by the still fallback because the result is unsuccessful with the fallback value.
- Approximation: Reviewed and applied. Still water is exact at its declared level; wave surfaces carry the outward bounds and admitted wave count of `prepare`. The height addition chooses the shifted level and the fallback resets to the exact still level.
- Total cost: Reviewed and applied. Still water allocates one constant wave sum and no wave tables; a declared wave body costs one wave admission and packing pass. The fallback reuses the still preparation only on refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareWater` keeps no state and delegates all tables to `prepare` or the still preparation. Each call depends only on its water declaration and gravity, so edit and undo give fresh surfaces and findings; no global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` is implemented by the prepared reader returned from `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. It returns height, upward unit normal and particle velocity at the caller's world horizontal place and film second, inverting the horizontal displacement for displaced waves and throwing `RangeError` when a phase, normal or inverse cannot be certified. Every place and second of any admitted sea is read by the same law; no branch names a subject.

Physics owns the wave surface evaluation and its inverse; the caller supplies coordinates and time only. The read is a geometric surface query and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Still water sums no waves; a sea without displacement needs no inverse; each inverse trial visits only displaced waves. A single place read reuses one inverse for height, normal and velocity rather than solving three times.
- Animation separation: Reviewed and applied. The surface is a closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The wave surface takes no motion from any body or shared frame; no carrier is re-simulated.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. One place at one instant is read.
- Geometric refinement: Reviewed and applied to the displacement inverse. Newton iterations with backtracking stop when the certified residual meets the film-resolution target, after at most 64 rounds; an unresolved inverse throws rather than returning a guessed point.
- Approximation: Reviewed and applied. Quick coefficient bounds decide ordinary reads, with tighter enclosures and exact sums when needed; height error and half-degree normal error are bounded by the preparation and certified against the film tolerances.
- Total cost: Reviewed and applied. For n waves with d displaced ones and k inverse trials, a read evaluates k·d + (n-d) wave angles; summing all waves in every trial would cost k·n. The prepared phase tables and scratch buffers are reused across the trials of the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`at` reads the prepared wave tables and writes only its own result; its trial scratch is call-local and no read depends on another. Repeated reads of one second belong to `frame`, which binds the second's phases once; random `at` order does not affect results and no global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`frame` is implemented in `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`: it binds one film second, checks that the time phase is representable, and returns a world-place reader answering height, upward normal and velocity with the same inverse and checks as `at`. Any admitted sea and any representable second are handled alike; no branch names a subject.

Physics owns the bound surface second; the caller supplies the second. No animation is constructed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Still water binds no phases; the n wave time angles are computed once at binding, and every place read then uses those phases instead of recomputing n angles per place.
- Animation separation: Reviewed and applied. The bound surface is evaluated in closed form; no dynamics simulation starts, no pose is overridden, and no input is mutated on success or failure.
- Relative-frame coupling: Reviewed and inapplicable. No body motion or carrier frame is coupled to the surface read.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. The reader answers one bound instant.
- Geometric refinement: Reviewed and applied as in `at`, with the same bounded Newton inverse and refusal when the residual target cannot be met.
- Approximation: Reviewed and applied as in `at`, using the same certified height, normal and velocity bounds; an unrepresentable bound time throws before reads.
- Total cost: Reviewed and applied. For n waves and p places of one second, binding computes n phases once instead of p·n; one n-number phase buffer lives as long as the bound second, and each place read allocates no buffer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The bound second owns its phase buffer and all places of that second share it; another bound second has its own buffer, so interleaved seconds do not disturb one another. No global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.series

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`series` is implemented by `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. It reads a flat path of X, Z and film-second triples in declared order, returns one sample per place in that order, and throws when the path length is not a multiple of three or any read would throw for `at`. The path and its seconds are the caller's; no branch names a subject.

Physics owns the ordered Eulerian surface read; each sample uses the same surface law and residual target as `at`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One sample is computed per declared triple; still or undisplaced water runs no inverse, and a path that fails validation throws before producing partial output.
- Animation separation: Reviewed and applied. The path is a prescribed list of places and seconds; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. Each sample uses its own world place and second; no body or carrier frame is coupled.
- Clearance pruning: Reviewed and inapplicable. There are no pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. Each triple is an independent instant query.
- Geometric refinement: Reviewed and applied. The inverse uses the same bounded Newton iteration and certification as `at`; a prediction from the previous sample is used only as a starting point, and a non-converging start or large wave turning restarts from zero. Unresolved reads throw rather than return an approximate point.
- Approximation: Reviewed and applied. Every accepted sample meets the same residual target as `at`; the prediction only selects the Newton start and may change the accepted sample only within that target, which is stated in the contract.
- Total cost: Reviewed and applied. For p places and n displaced waves the path is visited in time/place order; time phases are computed once per distinct second, and close places turn each wave once for prediction where a zero-offset inverse would turn them repeatedly. The path's last offset and Jacobian are call-local.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The last accepted offset, Jacobian and time-phase cache live only inside one `series` call and are never retained by `at` or `frame`. Visiting the same path in any order yields the same declared-order output within the residual target; scratch buffers are shared with synchronous reads of the same preparation and nothing from them is stored in the result. No global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.particle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`particle` is implemented by `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. Given rest coordinates and a second, it returns the world position of the material particle, throwing `RangeError` when the charged phase or horizontal position is unrepresentable. Any rest place of any admitted sea is read alike; no branch names a subject.

Physics owns the Lagrangian particle map of the wave surface; the caller supplies rest coordinates and time. The read is a geometric evaluation and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. No inverse, normal or velocity is computed; waves without displacement read no shift and skip their sine/cosine contribution, while still water returns the rest place unchanged.
- Animation separation: Reviewed and applied. The particle path is a closed trigonometric sum; no dynamics simulation starts, no pose is overridden and no input is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One rest place and instant are evaluated with no body or carrier coupling.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs; only representability of the resulting phase and position is checked.
- Approximation: Reviewed and applied. The particle position is certified within the same scale bound as the preparation, using a quick coefficient bound or exact outward sums when needed; a wave angle whose error is unbounded is passed to the exact path rather than guessed.
- Total cost: Reviewed and applied. For n waves one read evaluates n wave angles and returns one vector without allocating a table; evaluating the same place through `at` would instead run an inverse over displaced waves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`particle` reads the prepared tables, prepares nothing and returns a fresh vector. Fixed rest places over many seconds belong to `lagrangian`, which retains their angles; no global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.lagrangian

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`lagrangian` is implemented by `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. It accepts a flat plan of rest X and Z pairs, copies the places, prepares their per-wave angles once and returns a second-binding function producing an `ILagrangianFrame`; an incomplete plan or unrepresentable place/second phase throws. Any list of places is accepted and no branch names a subject.

Physics owns the precomputed Lagrangian particle and analytical normal evaluation; the caller supplies rest coordinates and film seconds. No animation is constructed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each wave angle at each rest place is computed once, and each bound second computes one time angle per wave; each `sampleInto` call turns no angle. Still or undisplaced water omits shift reads and slope work when no normal is requested.
- Animation separation: Reviewed and applied. The frame evaluation is a closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The prepared Lagrangian table is tied to its rest places and time; no moving body or carrier frame is simulated.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. Seconds are read individually.
- Geometric refinement: Reviewed and inapplicable. No root or bisection iteration runs; phase differences and trigonometric sums are computed with outward error bounds.
- Approximation: Reviewed and applied. Place angles and second angles are combined by outward-rounded trigonometric difference laws; an angle whose error cannot be bounded is carried as unbounded so the exact sum decides. Position is certified within the scale bound and normals within the stated angular bound.
- Total cost: Reviewed and applied. For n waves, p places and s seconds, the plan builds n·p place angles and each bound second builds n time angles and evaluates n additions per place, instead of turning n·p·s angles; tables retain 2n numbers per place and per bound second. Narrow bounds are calculated at most once per list and once per second after a quick bound fails.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The plan is copied at binding, so later edits of the caller's array do not change the prepared angles; its angles and phase tables are shared by all seconds bound from it. Each bound second owns its own table, and released buffers are dropped after writes. Nothing is global and an edited plan gets a new table.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`ground` is implemented by `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. It binds one film second and returns an `IAutoMovieMotionGround` whose height and normal reads use the same inverse and checks as `at`; unrepresentable bound or read phases throw. Every admitted sea and any representable second are handled alike, with no subject branch.

Physics owns wave surface height and normal; Kinematics owns placing objects on the ground. The operation supplies a surface reader and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A height read computes no normal or velocity; a normal read computes no velocity or height unless both are requested; both together reuse one inverse. Still water returns its constant height and upward normal with no inverse.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The ground surface takes no reaction from objects standing on it.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. Reads at one bound instant only.
- Geometric refinement: Reviewed and applied as in `at`, with the same Newton inverse and refusal when residual certification fails; a height-only read stops once height is certified and does not continue refining for a normal.
- Approximation: Reviewed and applied as in `at`. Height and normal bounds are certified against the film tolerances, and still ground refuses unrepresentable heights for independent normal reads as well.
- Total cost: Reviewed and applied. For n waves without displacement a height read takes n cosines, whereas `frame` takes n sine/cosine pairs and certifies normals; one n-number phase buffer lives as long as the bound second and reads allocate no buffer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The bound second shares its phase buffer across all height/normal readings, and each read returns independent values. A different bound second has its own buffer, and the object reads prepared tables only; no global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.spectrum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`spectrum` is implemented by `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. It returns a fresh list of the prepared waves, whether they displace the water horizontally, the certified upper slope bound, the certified height error and the horizontal inverse residual, plus the crest and reach scalars on `IPrepared`. Each value follows from the admitted wave declaration; still water has an empty wave list. No branch names a subject.

Physics owns the spectral bounds; Geometry uses them for depth and surface queries and Kinematics for schedules. The call returns data and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The list is built only when asked; still water lists no waves, and a sea without displacement has zero residual and no inverse Jacobian. Height readers that never ask for the spectrum do not pay for it.
- Animation separation: Reviewed and applied. The bounds are algebraic functions of the prepared waves; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The spectrum belongs to one surface and couples no moving frames.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and applied to the slope residual contract: the slope bounds the rise per horizontal metre over all phases and the residual bounds the distance at which a reader finds the water beside a queried world place. Where no horizontal inverse can be certified the slope is infinite rather than underestimated; the contract leaves interval clearance to its consumer.
- Geometric refinement: Reviewed and inapplicable. No bisection or root search runs here; bounds are direct sums and certified ratios.
- Approximation: Reviewed and applied. Height, displacement and slope bounds sum coefficient magnitudes outward over all phases and rely on no cancellation. The inverse residual is the certified target of the Newton reader; when no share can be certified the slope is unbounded. The height error is the tolerance to which readers certify height, and the displacement residual bounds the world-to-rest horizontal difference. Normal and velocity rounding are not included in this spectrum error and are stated separately by the surface contract.
- Total cost: Reviewed and applied. For n waves one pass builds n rows of five numbers and sums the crest and reach; no dense height evaluation is used to bound the surface. One list allocation returns a caller-owned copy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call produces a new list from the immutable prepared wave tables and mutates nothing; the caller can keep or discard it without affecting readers. No hierarchy or cache is prepared because none is required, and no global cache exists.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.ILagrangianFrame.sampleInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sampleInto` is implemented by the frame returned from `src/internal/fluid-waves/prepareWaveSum.ts#prepareWaveSum`. It writes the world position of one prepared rest place into a caller-supplied binary32 or binary64 buffer at an offset and, when a normal buffer is supplied, the unit upward analytical normal at its offset. An unrepresentable value throws `RangeError` before writing anything. Caller supplies place index, buffers and offsets; no branch names a subject.

Physics owns the particle position and analytical normal; the caller owns the destination buffers. The write is a geometric sample and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. No angle is turned in `sampleInto`; without a normal buffer no slope is summed; waves without displacement skip shift reads where the rest coordinate is not negative zero; still water writes the rest position and upward normal directly.
- Animation separation: Reviewed and applied. No dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated; on a refused destination nothing is written.
- Relative-frame coupling: Reviewed and inapplicable. One prepared rest place at a bound instant is read; no coupling group exists.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Geometric refinement: Reviewed and inapplicable. No solver rounds run; values are evaluated and converted directly.
- Approximation: Reviewed and applied. Position is certified within the preparation scale bound and normal within the angular bound, both as the destination format holds them. A value destination cannot represent is refused before any coordinate or normal is written, including a binary32 normal whose upward component underflows.
- Total cost: Reviewed and applied. For n waves one pass performs products and sums only; the frame's precomputed angles mean no trigonometric evaluation per sample, where `particle` would evaluate n angles for each place and second. Reference scratch is released after each write even on failure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sampleInto` reads the prepared angle tables of the plan and the bound second and prepares nothing. Inputs for place and normal exact sums are made once when both are needed; no table reference is retained after the write, including when a conversion throws. The frame retains no per-call state and no global cache exists.

- satisfied: true
