# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFluidWaves.ts` and `prepareWaveSum.ts` in `src/internal/fluid-waves` admit authored Gerstner waves or draw a wind sea from the Phillips spectrum, and prepare the readers of the surface. Waves that no surface can have are told, and the still surface at the stated level is given. All numbers come from the caller's sea and gravity or from the general law, and no branch knows a particular sea.

Callers with unrelated requests: the Compiler admits a staged sea in `resolveStagingWater.ts` and gives this law to the water queries of Geometry in `prepareEnvironmentWaves.ts`. Film gives it to the same queries for its cameras in `prepareEnvironmentMedia.ts`, and Render draws the sea in `prepareStagedWaves.ts`. Forces in simulations take the same preparation through `prepareWaveFrame.ts`. A stated gravity reaches it unchanged, and a gravity of zero is refused.

The Compiler checks zero gravity in "admits the waves of one water once for %i statements, and refuses them once without gravity" in `resolveStagingWater.test.ts`. Film checks it in "tells waves under zero gravity and leaves the water at its rest level" in `prepareEnvironmentMedia.test.ts`. Both focused checks passed. The first influence measurement run received three warnings for a wind-limited sea where it expected one. The wave reader passed the subsequent checks for the same sea at both choppiness values. The complete force fit and its calm control still need separate verification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Admission ends at the first bad wave, and the tables are made at the first good one. A sea without horizontal displacement gets no Jacobian, and a mixed one gets it for its displaced waves alone. In `prepareFluidWaves.test.ts`, "a wind sea draws %i spatial modes without discarded dispersion" and "counts conversions from wind modes to wave tables" count that work.
- Physical response: Reviewed and applied. Waves in deep water have a closed dispersion law, so nothing is simulated.
- Coupling: Reviewed and inapplicable. The waves are a linear sum and take nothing from bodies.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. No surface pair is compared.
- Contact and convergence: Reviewed and applied to admission. The sum of the steepnesses is enclosed outward and is summed exactly only where the enclosure cannot tell whether it stays below one. "#8152: admits near-unit dyadic steepness prefixes below one and refuses the first offending wave" covers that limit.
- Approximation: Reviewed and applied to the spectrum and the bounds. The sea is the stated number of waves of the spectrum, which its author chooses. Each wave has the variance of its band. Geometry cuts a band wider than a factor of two at each doubling and reads the Phillips density eight times in each part. `packages/geometry/predicate/random/AutoMovieGeometrySpectralField.md` states an error within about 1.5e-6 of the whole variance for parts of that width. Eight reads over a whole wide band had no such bound, so a sea of few waves now has other amplitudes, and with them another crest, other slopes and another greatest choppiness. Bounds of height, displacement and slope are rounded outward. The scale of the slopes is a power of two whose exponent is read from bits, so it depends on no rounded logarithm of the host.
- Total cost: Reviewed and applied. For `n` waves the admission and the binding pass over them a fixed number of times and keep about sixteen flat tables of `n` numbers, and five more for displaced waves. A wind sea whose spectrum spans `d` doublings takes at most `8(n + d)` reads of the density, so the finer cut of wide bands adds work only to a sea of few waves. The control is a preparation for each of `r` readings, which draws the spectrum `r` times. "reads the shifts of %i waves once for reach, displacement and all readers" in `prepareWaveSum.test.ts` counts the reads of the packed shifts at two sizes. `prepareWaveSum.ts` takes the packed tables alone.

"gives %i waves the variance of the Phillips spectrum in their bands" in `prepareFluidWaves.test.ts` compares seas of one, two and three waves with the closed integral of the spectrum within 1.5e-6 of the whole variance. "scales a greatest slope next to a power of two without losing the normal" in `prepareWaveSum.test.ts` reads the normal on both sides of such a slope. Both checks passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call admits and packs its sea once, and all readers share the tables, so no read prepares any. "#8152: public wave preparation keeps independent order-invariant inverse reads, exact analytic truth, edits, and minimal work at N and 2N" in `prepareWaveSum.test.ts` counts the buffers of the preparation and of the reads. The answer depends on the sea and the gravity alone, so an edit or its undo gives what a fresh call gives, and there is no global cache.

Within one request the consumers prepare a sea once: Film and Geometry once for all waters that share a statement, the Compiler once for all statements of a staging, and a simulation once for a statement in `createWaveFrameCache.ts`. The Compiler admits a staged sea before the simulation reads it, because refused waves change the level at which the water stands. A normalized staging is recorded as data and cannot hold a reader, so the simulation and later the picture bind the sea again, each in one pass that is linear in the waves. No reader exists that could be handed over between them.

The refusal or the warning stands beside the value. The Compiler tells a limited choppiness once and states the limited one in the staging, so the simulation and Render draw the same waves and tell nothing again.

"tells a sea that would fold once, and moves the body as the sea of the told choppiness does" in `resolveStagingWater.test.ts` expects one warning in the whole result and equal motions. "prepares the waves that %i waters share once, and none that no camera can see" in `prepareEnvironmentMedia.test.ts` counts the seas of Film. Both consumer checks passed locally, including the shared and unseen waters.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.prepareWater

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareWater` gives the surface of any declared water body: a still one at `water.height`, or its waves about that height. Waves that are refused leave the still surface and their finding. Geometry owns the outline of the water.

The law of waves belongs to Physics, and so does its rest level for a water that is declared with a height. The caller gives a declaration and a gravity and receives its surface in the axes of the water. Only `height` and `waves` are read, still water makes no table, and any gravity is accepted for it. The water queries of Geometry and the Compiler place the level themselves, because there it follows the pose of the water, and take the waves from `prepare`. Both ways reach the same `prepareFluidWaves.ts`, so the law is written once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Still water prepares no table and reads no gravity. "counts water preparation by displacement demand" in `AutoMoviePhysicsFluidWaves.test.ts` bounds the buffers of still, flat and displaced water at two sizes.
- Physical response: Reviewed and applied. The surface is still or follows the closed law of `prepare`.
- Coupling: Reviewed and inapplicable. The water takes nothing from bodies.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. No surface pair is compared.
- Contact and convergence: Reviewed and inapplicable to still water. Waves are admitted as by `prepare`.
- Approximation: Reviewed and applied to storage. A height that a destination of 32 bits cannot hold within the tolerance is refused before anything is written. "still water refuses a one-metre storage error before writing either vector" covers it.
- Total cost: Reviewed and applied. It adds one sum of two heights to `prepare`, and the case above requires fewer buffers and bytes for flat water than for displaced water.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It has the admission and the tables of `prepare` and keeps nothing itself, so each call depends on its water and gravity alone. There is no global cache.

"restores a water sample after a rejected edit and undo" and "combines water.height with shared wave laws and falls back to still water.height on refusal" compare values and findings. Both focused cases passed.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` gives the height, the upward normal and the velocity of the surface at a horizontal place of the world and a second. Displaced waves need the rest place of the water that stands there, which it finds by inverting the displacement. It throws a `RangeError` when it cannot certify the result.

The surface follows from the wave law, which Physics owns, and any place and second of any sea are read alike. Height, normal and velocity are the result, and one inverse serves all three. It runs the same `sample` as `frame` and binds the second for a single place.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Still water sums nothing, waves without displacement need no inverse, and a trial of the inverse visits displaced waves alone. "#8336: mixed displaced and flat waves reuse horizontal Jacobian and ground skips velocity calculations" covers mixed seas.
- Physical response: Reviewed and applied. Two horizontal coordinates are solved for displaced waves, and the rest is closed.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One place at one instant is read.
- Contact and convergence: Reviewed and applied to the inverse. Newton steps with backtracking end when the residual with its outward error meets the target, after at most 64 rounds, and an unresolved inverse throws. "throws for an overflowing live phase and an inverse stalled above film resolution" covers the refusal.
- Approximation: Reviewed and applied. Quick bounds accept ordinary reads, and tighter enclosures and then exact sums decide where they cannot. The normal is certified within half a degree and the height within 5e-5 of the scale of the sea.
- Total cost: Reviewed and applied. For `n` waves with `d` displaced ones and `k` trials, a read turns `k d + (n - d)` angles, where trials over the whole sea would turn `k n`. "counts directed wave angle proofs" and "counts scaling products across repeated normal reads" count the work of the certificates against controls.

The power of two that scales the slopes is read from the bits of the greatest one. That makes no buffer and takes no directed step, so by the source the limits of these counts stand. The focused checks of both counts passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads take the prepared tables and overwrite scratch buffers of the reader, whose contents no answer refers to. No read starts from the answer of another, so the order of reads does not matter. The phases of the second are made for each call, which is right for a single place, and repeated reads of one second belong to `frame`. There is no global cache.

"#8152: public wave preparation keeps independent order-invariant inverse reads, exact analytic truth, edits, and minimal work at N and 2N" compares orders and edits. The focused case passed.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.frame

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` binds one second and gives the readings of `at` for many places. A phase that no number holds throws when the second is bound.

Callers: `prepareWaveFrame.ts` in `src/internal/influence` reads the height, the normal and the velocity for the forces of simulations, and each of them enters the frame of the surface. Readers of the height alone use `ground`.

For measured forces, `src/internal/influence/prepareWaveFrame.ts` asks for the tighter internal preparation. The ordinary height error can exceed the remaining tolerance of a force fit even as the fit interval shrinks. If the reader cannot certify a sample, `measureInfluence.ts` repeats the measurement with ordinary bounds, rebuilding the dependent curves. The public preparation keeps the ordinary limits.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Still water binds nothing, the phases of a second are made once, and all three quantities are what a read gives. A reader of the height or the normal alone has `ground`.
- Physical response: Reviewed and applied as in `at`.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. Places at one instant are read.
- Contact and convergence: Reviewed and applied as in `at`, with the same inverse and refusals.
- Approximation: Reviewed and applied as in `at`, with the same certificates.
- Total cost: Reviewed and applied. For `n` waves and `p` places of a second, `n` phases are made, where `at` makes `p n`. One buffer of `n` numbers lives as long as the bound second, and reads allocate no buffer. "#8152: public wave preparation keeps independent order-invariant inverse reads, exact analytic truth, edits, and minimal work at N and 2N" in `prepareWaveSum.test.ts` counts that buffer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The phases and their bounds are shared by all places of the second, and each bound second has its own, so interleaved seconds do not disturb each other. `prepareWaveFrame.ts` keeps the reader of the second that it was asked last. There is no global cache.

"interleaves frames of a displaced wave and an orthogonal vertical wave" compares interleaved seconds. The focused case passed.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.series

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` reads a declared path of places and seconds with the inverse and checks of `at`, and returns the samples in the declared order. A path whose length is not a multiple of three, and any read that `at` would refuse, throw.

Callers: `src/internal/influence/prepareWaveFrame.ts` reads with it the places that `src/internal/influence/readFlowPoints.ts` asks for at one second, the eight parts of one solid that a fluid pushes. The path holds only these places, so what is written for a solid depends on its pose and its second alone. A caller that names which read failed keeps every place by itself, and `at` and `frame` remain the random reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One sample is made for each stated place, and still or undisplaced water evaluates no inverse.
- Physical response: Reviewed and applied as in `at`.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. Each place is read at its own second.
- Contact and convergence: Reviewed and applied. The offset equation is `F(o) = o - D(q + o, t)` with `dD/dq` of spectral norm at most the steepness, so `F_o` is invertible and the root is unique wherever the margin is positive. The next start solves `F_o dOffset = -(F_q dq + F_t dt)` at the last accepted read. It is used only while every wave turns by at most one radian and the start lies within the reach; a start that cannot meet the residual target restarts from zero, and every accepted read passes the same certificates as `at`.
- Approximation: Reviewed and applied. The prediction chooses only where Newton's iteration begins. A sample may differ from the one of `at` within the residual target.
- Total cost: Reviewed and applied. For `p` places and `n` displaced waves the path is sorted in `O(p log p)`, the time phases are made once for each distinct second, and a prediction turns each wave once. Close places need fewer evaluations of the inverse than a start from zero; places far apart cost what `at` costs plus that one turn.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The last accepted offset and Jacobian live only within one call. No read of `at` or `frame` starts from them. The path is visited in the order of its seconds, X and Z, so a permutation of it gives the same samples. Scratch buffers of the surface are shared with the other synchronous reads and nothing of them is retained in a result.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.particle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` gives the place of the water whose rest place is stated, at a second. A place that cannot be certified throws a `RangeError`. Any rest place of any sea is read alike.

The path of the water follows from the wave law, which Physics owns. The result is one place, and the read sums only the rise and the displacement of the waves for it. It is another question than that of `at` and `frame`, which find the water that stands at a place of the world through an inverse. `lagrangian` answers this one for many places over many seconds from prepared angles, which a single place does not need.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. No inverse, normal or velocity is calculated, and waves without displacement take no sine and read no shift. "forward reads skip %i flat shift pairs but retain signed zero and exact replay" counts the shifts.
- Physical response: Reviewed and applied. The motion of the water is a closed form.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. The place is certified within 0.005 of the scale of the sea, by a quick bound or else by exact sums. "moves the particle on its trochoid at the deep-water frequency" compares it with the analytic path.
- Total cost: Reviewed and applied. For `n` waves a read turns `n` angles once and allocates no buffer, where the same place through the inverse of `at` turns its displaced waves again for each trial. "counts directed wave angle proofs" compares its certificates with a control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It reads the prepared tables, prepares nothing and returns its own vector. Fixed places over many seconds belong to `lagrangian`, which keeps their angles. There is no global cache.

"displaces the material point at its phase and reads the Eulerian surface there" compares it with `at`. The focused case passed.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.lagrangian

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` copies a list of rest places and prepares them for many seconds. An incomplete list and a phase that no number holds throw. Any list of places is taken.

Callers: `packages/render/src/internal/staged-waves/prepareStagedWaves.ts` draws the water of a staged sea with it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The angle of each wave at each place is turned once, and each second turns one angle for each wave. "turns the angle of a wave at a rest place once, however many seconds are drawn" counts them.
- Physical response: Reviewed and applied. The motion of the water is a closed form.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. Seconds are read singly.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. The angle of a place and that of a second are joined by the exact law for a difference, and the rounding is enclosed outward. An angle whose error is not known is passed on as unbounded, so that the exact sum decides. "keeps unknown Lagrangian trig bounds unclamped, runs lazy table refine once, and certifies tight-screen normals without allocations (#8829)" covers it.
- Total cost: Reviewed and applied. For `n` waves, `p` places and `s` seconds, `n(p + s)` angles are turned, where `particle` turns `n p s`. The tables keep `2n` numbers for each place and for a bound second. The narrow bounds are calculated at most once for a list and once for a second, and only after a quick bound failed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The list and its angles are kept by the caller's reader and shared by its seconds, and Render keeps that reader while the motion is shown. The list is copied, so a later edit of it changes nothing. There is no global cache.

"lagrangian(plan)(t).sampleInto matches particle position, analytical surface normal, and reach bound" compares it with the other readers. The focused case passed.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.ground

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` binds one second of the surface as a ground with heights, normals or both. Kinematics owns what stands on it.

Callers: `prepareEnvironmentWaves.ts` in the Compiler and `prepareEnvironmentMedia.ts` in Film read heights with it through the water queries of Geometry, the one for the depth of water on a link route and the other for whether a camera is in the water.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A height needs no normal and no velocity, a normal no height, and both together one inverse. Both callers take the height alone. "#8336: mixed displaced and flat waves reuse horizontal Jacobian and ground skips velocity calculations" covers it.
- Physical response: Reviewed and applied as in `at`.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. Places at one instant are read.
- Contact and convergence: Reviewed and applied as in `at`. The inverse of a height ends when the height is certified and does not go on for a normal, so its last bits can differ from those of `frame` within the same tolerance.
- Approximation: Reviewed and applied as in `at`. "still ground refuses unrepresentable heights for independent normal reads too" covers still water.
- Total cost: Reviewed and applied. For `n` waves without displacement a height takes `n` cosines, where `frame` takes `n` pairs of sine and cosine and certifies a normal. One buffer of `n` phases lives as long as the bound second, and reads allocate none. "counts directed wave angle proofs" compares the certificates with a control.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The phases of the second are shared by all readings, and each reading returns its own values. Geometry keeps the reader of the second that it was asked last in `prepareWaterWaves.ts`. There is no global cache.

"binds a later crest's ground at full height with an upward normal" compares a later second with the analytic crest. The focused case passed.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.IPrepared.spectrum

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` lists the prepared waves, whether they displace the water, the greatest rise of the surface per metre, the greatest error of a height and the greatest distance at which a reader finds the water beside the place that is asked. Geometry bounds the depth along a path with them and needs no wave law of its own. Still water has an empty list.

Callers: `prepareEnvironmentWaves.ts` in the Compiler and `prepareEnvironmentMedia.ts` in Film pass it to the water queries of Geometry. A link route takes the waves and their bounds. A read at a point takes the height error alone, with which `prepareWaterQuery.ts` refuses a level that rounds the waves away. `src/internal/influence/prepareWaveChange.ts` takes the waves and all bounds, that distance too, to bound how fluids push bodies between two readings.

For a precise frame, `certifyCandidate` encloses the sine and cosine together. The phase sum has at most five roundings on any term. The largest phase and trigonometric error times the total shift must fit the residual budget for displaced modes, and times the sum of amplitudes must fit the height budget for all modes. The reader throws `RangeError` on an unresolved query. The force calculation must also account for inverse stretch and rounding in the final normal and velocity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Nothing is listed or bounded until it is asked, so the readers of heights here do not pay for it, and a force asks once for each fluid whose change it has to bound. A point query of Geometry needs the height error where adding the level rounds, and pays one list for each water, however many points it reads.
- Physical response: Reviewed and applied. The bound follows from the closed form of the waves.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable here. The reader of the bound decides what lies between two places.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. The height over the rest places rises by at most the sum of each amplitude times its wavenumber, since no cosine rises faster. The horizontal map shrinks a distance to no less than its certified share, so the rise over the world is that sum divided by the share. Every step rounds outward, and where no share is certified the rise is unbounded. The error is the tolerance to which the height readers are certified. For force measurement the internal `prepareFluidWaves` accepts a tighter request. `prepareWaveSum` caps the height error and inverse residual at 1e-13 of the crest. The ordinary public readers keep their original tolerances. The distance is the target of the inverse. Each path on which `invert` returns goes through `certifyCandidate`, which accepts the exact origin or a residual that is within the target together with the outward error of its phases, sines and sums. So it bounds a distance over the surface and not that of the rest places, which is up to `1 / least` times as long, as the public text says. Without displaced waves nothing is inverted and it is 0. It does not hold the rounding of the sums that give the normal and the velocity.
- Total cost: Reviewed and applied. For `n` waves one pass makes `n` rows of five numbers and one sum. Bounding the rise by dense heights would turn `n` angles for each of them and prove nothing between two.

In `prepareWaveSum.test.ts`, "bounds the rise of a displaced sea between any two places, and names no bound without a certified share" compares the rise with dense heights and expects none for a sea without a share, and "finds the water within the stated residual of the place that is asked" compares the distance with `residual`. Both checks passed locally. `src/internal/fluid-waves/prepareFluidWaves.test.ts#certifies the measured force frame against a moving trochoid and refuses unresolved phases` passed for zero and nonzero displacement. The test checks height, normal and velocity at known material points and a refusal at a million metres. "keeps the measured sea within the force budget across the submerged corners" passed at two choppiness values with the same modes and warnings as the ordinary preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It reads the prepared tables and changes nothing. Each call makes a new list that the caller owns, and `prepareWaterWaves.ts` in Geometry asks once for each water and keeps the answer. There is no global cache, and it has no finding of its own.

`packages/geometry/src/internal/environment-runtime/prepareWaterQuery.test.ts#prepares the displaced wave envelope once across support reads` counts one listing for repeated depth reads at eight and sixteen waves, then two after a fresh preparation. That Geometry case was not run here.

- satisfied: true

# src/fluid/AutoMoviePhysicsFluidWaves.ts#AutoMoviePhysicsFluidWaves.ILagrangianFrame.sampleInto

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-waves/prepareWaveSum.ts` writes the place of one prepared rest place at the bound second, and its upward normal if a buffer for it is given. What the buffer cannot hold within the tolerance throws, and then nothing is written. The buffers and offsets are the caller's.

Callers: `packages/render/src/internal/staged-waves/prepareStagedWaves.ts` fills its vertices with it and asks for normals on the top face alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. No angle is turned, and without a buffer for the normal no slope is summed. Waves without displacement read no shift where the rest place is not a negative zero.
- Physical response: Reviewed and applied. The motion of the water is a closed form.
- Coupling: Reviewed and inapplicable. No bodies react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. The place is certified within 0.005 of the scale of the sea and the normal within half a degree, both as the buffer holds them. "keeps a steep representable normal upward and fails atomically when binary32 underflows the upward component" and "writes a point that its buffer can hold and nothing of any other" cover both widths.
- Total cost: Reviewed and applied. For `n` waves one pass takes products and sums alone, where `particle` turns `n` angles for each place and second. "counts fallback work per Lagrangian sample" bounds the work where the exact sum decides.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

It reads the angles of the list and of the second and prepares nothing. Where place and normal both need exact sums, their inputs are made once. References to the tables are released after each write, also when it throws. There is no global cache.

"rejects incomplete plans and invalid destinations before writing either vector" covers the buffers. The focused case passed.

- satisfied: true
