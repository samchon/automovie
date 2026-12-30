# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Trace steady and gusty declarations through repeated field reads and a direction edit. Compare retained coefficients and output with fresh preparation.

`@automovie/physics` owns preparing atmospheric wind fields (`src/physics/dynamics/AutoMoviePhysicsWind.ts#prepare`, delegating to `readWind`, `prepareWindField`, and `answerWind`) with optional power-law shear (NREL/TP-5000-60429, eq. 4-2) and longitudinal Kaimal gust harmonics (TurbSim v2, eq. 23, 16 logarithmic bands). Every field (`at`, `peak`, `density`, internal `[windSpectrum]`) and finding traces directly to caller `wind`, serving arbitrary vectors, shear, gusts, and seeds without subject-specific branches. Verified across `prepareWindField.test.ts`, `drawGusts.test.ts`, `prepareBeamSway.test.ts`, and `preparePlateSway.test.ts` (passed in the `97/98` waves/wind/drag and `49/49` clearance/wind runs).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareWindField.ts`: skips `drawGusts` when `speed === 0` or gusts are absent/zero-intensity, returns a lightweight steady/still `IPreparedWindField` with 0 `Float64Array` allocations when `count === 0` (`prepareWindField.test.ts` `buffers === 0`), and packs all gust parameters once into one flat `Float64Array(4 * count)` (`harmonics`) plus one `Float64Array(count)` (`timePhases`) when `count > 0`.
- Physical response: Reviewed and applied; closed-form velocity field and Kaimal harmonic load driver with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; wind field setup performs no clearance proof.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; 16-band Kaimal spectrum normalized to declared intensity with exact analytical `peak` bound (`Infinity` under positive unbounded shear) and structured findings on invalid inputs.
- Total cost: Reviewed and applied in `prepareWindField.ts`: O(1) with 0 typed buffers for steady/still wind (`count === 0`) and O(G) setup (`G = 16`) with 2 `Float64Array` buffers (`4 * G` harmonics + `G` `timePhases`) released with the `IField` for gusty wind, beating per-sample spectrum draws and per-call object arrays (verified in `97/98` waves/wind/drag and `49/49` clearance/wind).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepare` validates `wind` once through `readWind`, draws seeded gusts once via `drawGusts` (0 buffers when `count === 0`), and precomputes packed `harmonics` (`amplitude`, `k`, `speed * k`, `phase`), unit `direction`, and `peak` once before any `at`, `sway`, or `plates` read. Internal `[windSpectrum]` shares the single packed `harmonics` `Float64Array` reference across all spatial readings (`tables.size === 1` at `N = 8, 16` in `prepareWindField.test.ts`), and `prepareBeamSway.test.ts` plus `preparePlateSway.test.ts` verify edit and undo parity against fresh preparation with zero global caches and defensive copies.

- satisfied: false

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IField.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare the full vector at distinct heights and times, including still air. Count setup work during repeated sampling separately from the returned vector.

`@automovie/physics` owns evaluating prepared wind velocity `(point, t) -> IAutoMovieVector3` (`src/internal/wind/prepareWindField.ts`). Every operation traces to `(point, t)` and prepared `mean`, `shear`, `direction`, and packed gust arrays, serving arbitrary world coordinates, film seconds, uniform or sheared steady winds, and gusty winds without subject-specific branches. Verified in `prepareWindField.test.ts` and `prepareBeamSway.test.ts` (passed in `97/98` waves/wind/drag and `49/49` clearance/wind).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareWindField.ts`: steady or still wind (`count === 0`) executes 0 gust loops and 0 cosine calls, uniform wind (`exponent === 0`) executes 0 `powBinary64` calls, `scaleAt(y)` computes scalar shear before returning one `{ x, y, z }` vector, borrowed point coordinates finish reading before touching `timePhases` (preventing reentrant nested read clobbering), and consecutive reads at the same `t` reuse `timePhases` keyed by `Object.is(t, cachedT)` (`writes === modes` across `N = 8, 16` points per new `t` in `prepareWindField.test.ts`).
- Physical response: Reviewed and applied; closed-form velocity evaluation with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled body groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant point query.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; evaluates prepared 16-band Kaimal harmonic sum and deterministic `powBinary64` shear directly with `Math.max(0, y)` clamp.
- Total cost: Reviewed and applied in `prepareWindField.ts`: O(1) for steady wind and O(G) (`G = 16`) for gusty wind with 0 typed-buffer allocations, 1 output vector per call, and `modes` phase writes across `N = 8, 16` same-second reads (`prepareWindField.test.ts` passed), beating uncached spectrum draws.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`IField.at` reads from the packed `harmonics` `Float64Array` prepared once in `prepare` and reuses `timePhases` across consecutive samples keyed by `Object.is(t, cachedT)` (`writes === modes` at `N = 8, 16`, reentrant nested getter parity, and edit/undo fresh-calculation parity in `prepareWindField.test.ts` and `prepareBeamSway.test.ts`), performing zero gust preparation on reads and returning fresh `{ x, y, z }` objects with zero global caches.

- satisfied: false

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.sway

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare steady and gust-driven beam response after changing one stiffness input and restoring it. Count coefficient construction separately from sampled angle work.

`@automovie/physics` owns preparing the closed-form damped first-mode bend of a tapered elastic cantilever beam in wind (`src/physics/dynamics/AutoMoviePhysicsWind.ts#sway`, delegating to `src/internal/wind/prepareBeamSway.ts`, Habel, Kusternig and Wimmer 2009, sections 4.1, 4.2, and 5.2). Every parameter (`taper`, `loadToSlope`, `loadToTip`, `omega`, `midpoint`, transverse `lateral` and `axis`, modal gains/lags, `peak`) and finding (`drag = 1` default, quasi-static custom-field warning, invalid beam errors) traces directly to caller `beam` and `field`, serving arbitrary tapered cantilevers and winds without subject-specific branches or time-stepping simulation. Verified in `prepareBeamSway.test.ts` and `taperedTipCompliance.test.ts` (passed in `97/98` waves/wind/drag and `49/49` clearance/wind).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareBeamSway.ts`: precomputes `measureBeam`, midpoint, transverse axes, and modal transfer gains/lags once at setup, short-circuits `loadToSlope === 0` before calling `field.at` or `[windSpectrum]` (`reads === 0` at `N = 8, 16` in `prepareBeamSway.test.ts`), short-circuits steady or zero-transverse wind to a precomputed `steady` `IBend` (0 per-frame trig loops), and packs gusty modes into one flat `Float64Array(3 * count)` while accumulating `peak` in one pass.
- Physical response: Reviewed and applied; closed-form tapered cantilever compliance and first-mode damped harmonic transfer function with 0 simulation starts.
- Coupling: Reviewed and applied; independent one-way wind-driven cantilevers (0 coupled multi-body groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; beam sway query.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; linearizes squared transverse wind about mean wind for gusts, uses cancellation-free foreshortening `slopeAtTip / (stretch + 1)`, bounds tip angle conservatively by `peak`, and documents the small-slope regime (`slope << 1`) and custom-field quasi-static warning.
- Total cost: Reviewed and applied in `prepareBeamSway.ts`: O(G) setup (`G = 16` gusty with one flat `Float64Array(3 * G)` and single-pass `peak`, O(1) steady/custom/zero-drag with `0` custom field reads at `N = 8, 16`) and O(G) per-second read (`O(1)` steady) with zero simulation buffers to release (verified in `prepareBeamSway.test.ts` and `taperedTipCompliance.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`sway` reads `field[windSpectrum]?.(midpoint)` directly from a prepared `IField` without re-running `drawGusts` or allocating intermediate harmonic object arrays (`tables.size === 1` shared packed `Float64Array`), precomputes beam compliance and packed modal harmonics once, and on steady wind precomputes `steady` once so each `t` read only copies `{ tip, axis }` and reuses `steady.angle`, with zero global caches and verified edit/undo parity against fresh preparation in `prepareBeamSway.test.ts` (`preserves bound velocities and bends across gust and damping edits and undo`).

- satisfied: false

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IBend.angle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check the root and tip ratios and an interior height on repeated calls. Include the cost of producing the bend handle.

`@automovie/physics` owns evaluating the elastic cantilever rotation angle (degrees) at normalized length `ratio in [0, 1]` on a sampled `IBend` (`src/internal/wind/prepareBeamSway.ts` lines 71-104). The calculation traces directly to `ratio`, `taper`, `loadToSlope`, and instant `pressure`, returning `0` when `pressure === 0 || loadToSlope === 0`, throwing `RangeError` outside `[0, 1]`, and otherwise returning `atan2(slope, 1) * 180 / pi`, serving arbitrary valid ratios and tapered beams without subject-specific branches. Verified in `prepareBeamSway.test.ts` (passed in `97/98` waves/wind/drag and `49/49` clearance/wind).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `prepareBeamSway.ts`: zero-pressure bends skip slope arithmetic and `atan2` after `checkRatio`, and positive bends inline `slope` directly inside `angle` (eliminating the former nested `slope` closure per `IBend`) with O(1) arithmetic (1 division, 4 products, 1 `atan2`).
- Physical response: Reviewed and applied; closed-form cantilever deflection tangent with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant angle query.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact analytical tapered-beam slope with `atan2(slope, 1)` bounding turn below 90 deg and `checkRatio` enforcing `[0, 1]`.
- Total cost: Reviewed and applied in `prepareBeamSway.ts`: O(1) arithmetic and 0 allocations per `angle(ratio)` call with the nested `slope` closure removed (verified in `prepareBeamSway.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`IBend.angle` reuses `taper` prepared once in `sway` and `slopeScale = pressure * loadToSlope` computed once per `IBend`, performing zero beam recomputation across multiple `ratio` reads along the same beam; steady winds reuse one `steady.angle` closure across all seconds, with zero global caches and edit/undo parity verified in `prepareBeamSway.test.ts` (`preserves bound velocities and bends across gust and damping edits and undo`).

- satisfied: false

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.plates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare one shared plate law for multiple plates with fresh laws for identical inputs, then change shear and restore it.

`@automovie/physics` owns reducing cantilever tip wind sway to shared shader-ready plate parameters `IPlates` (`src/physics/dynamics/AutoMoviePhysicsWind.ts#plates`, delegating to `src/internal/wind/preparePlateSway.ts`). Every field (`mean`, `direction`, `shear`, `slope`, `harmonics`, `peak`) and finding traces directly to caller `beam` and `wind` (`IAutoMovieWind | IField`), giving every plate on one beam kind the exact tip turn of `sway` at its midpoint without per-plate simulation or subject-specific branches. Verified in `preparePlateSway.test.ts` (passed in `97/98` waves/wind/drag and `49/49` clearance/wind).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `preparePlateSway.ts`: accepts a prepared `IField` to skip repeating `readWind` and `drawGusts` (`seedReads === 1` across multiple beams), reads shared packed `IWindSpectrum.harmonics` directly with 0 intermediate object array allocation, reads `drawGusts` directly on raw `IAutoMovieWind` without allocating a discarded `IPreparedWindField`, accumulates `swing` in one pass, and produces empty `harmonics` in still or steady air.
- Physical response: Reviewed and applied; closed-form modal reduction for instanced plates with 0 simulation starts.
- Coupling: Reviewed and applied; independent one-way wind-driven plates (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; parameter preparation.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied in `preparePlateSway.ts`: exact algebraic reduction of `sway`'s linearized first-mode formula with conservative `turn = slope * speed^2 * (1 + sum |gain_i|)`, and custom `IField` lacking `[windSpectrum]` emits the quasi-static assumption finding while sampling `field.at` once (`samples === 1`).
- Total cost: Reviewed and applied in `preparePlateSway.ts`: O(G) setup (`G = 16`) once per beam kind rather than per plate instance with zero retained typed buffers, single-pass `swing`, shared packed `IWindSpectrum.harmonics`, and direct `drawGusts` on raw `IAutoMovieWind` (verified in `preparePlateSway.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

When passed a prepared `IField`, `plates` reuses its shared packed `harmonics` `Float64Array` via `[windSpectrum](ORIGIN)` without re-validating `wind`, re-running `drawGusts` (`seedReads === 1`), or allocating intermediate harmonic arrays; raw `IAutoMovieWind` calls `drawGusts` directly without allocating a discarded `IPreparedWindField`; and the resulting `IPlates` constants are shared across all plates of that beam kind with zero global caches and verified edit/restore parity against fresh `plates(beam, GUSTY)` at `N = 8, 16` (`preparePlateSway.test.ts`).

- satisfied: false

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IPlates.peak

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Verify zero shear-dependent evaluations in the uniform case and the expected variation for a height-dependent field at the same plate sizes.

`@automovie/physics` owns evaluating the conservative upper bound on plate tip rotation angle (degrees) for any plate whose midpoint height is at most `top` world metres (`src/internal/wind/preparePlateSway.ts` lines 78-82). The calculation traces directly to `top` (read only under shear) and prepared `turn` and `shear`, serving arbitrary heights (clamping `top < 0` to 0 under positive shear) and uniform or sheared winds without subject-specific branches. Verified in `preparePlateSway.test.ts` (passed in `97/98` waves/wind/drag and `49/49` clearance/wind).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `preparePlateSway.ts`: precomputes `uniform = atan2(turn, 1) * 180 / Math.PI` once during `plates` when `shear === null && turn !== 0` and returns `uniform` directly in O(1) when `turn === 0 || shear === null` with 0 `atan2` or `powBinary64` calls per read.
- Physical response: Reviewed and applied; closed-form upper bound with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; scalar bound query.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; conservative triangle-inequality gust bound using deterministic `powBinary64` and `Math.max(0, top)` clamp, consistent with `ISway.peak`.
- Total cost: Reviewed and applied in `preparePlateSway.ts`: O(1) arithmetic and 0 allocations per call with `uniform` precomputed once when `shear === null` (verified across `N = 8, 16` reads, `peak(-5) === peak(50)`, and `peak(Infinity) === 0` in `preparePlateSway.test.ts`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`IPlates.peak` reuses `turn`, `shear`, and precomputed `uniform` (`shear === null`) prepared once in `plates` with zero harmonic or beam recomputation and zero global caches, verified across `N = 8, 16` mutated/edited/restored reads matching fresh `AutoMoviePhysicsWind.plates(beam, GUSTY)` (`preparePlateSway.test.ts`).

- satisfied: false
