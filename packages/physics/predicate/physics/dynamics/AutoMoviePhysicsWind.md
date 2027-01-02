# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` reads the caller's wind declaration through `src/internal/wind/readWind.ts#readWind`, evaluates and admits it through `src/internal/wind/prepareWindField.ts#prepareWindField`, and wraps the result with its findings through `src/internal/wind/answerWind.ts#answerWind`. It produces a wind field whose velocity law, peak speed and density come from the stated mean, optional power-law shear and optional Kaimal gusts; unusable shares are omitted with findings. No branch names a scene or subject.

Physics owns wind laws and the field preparation used by `sway`, `plates` and force calculations. The operation prepares a closed-form velocity field and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Gusts are drawn only for a moving wind with positive intensity; still air, steady flow and zero-intensity wind allocate no gust mode buffers and draw zero waves. The field is built once per call and all readers share it.
- Animation separation: Reviewed and applied. The wind field is a closed-form function of place and time; no dynamics simulation starts, no pose is overridden, and no supplied curve, timing or attachment is mutated on success or failure.
- Relative-frame coupling: Reviewed and inapplicable. The air is prescribed and takes no reaction from any body or carrier.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. No surface clearance is asserted.
- Geometric refinement: Reviewed and inapplicable. There are no bisection or root-refinement rounds; the gusts are synthesized from the declared spectrum and seed.
- Approximation: Reviewed and applied to the spectrum. Sixteen bands from L/64 to 64L carry about 92 percent of the Kaimal variance; amplitudes are normalized to the stated intensity, and each band wave uses the band geometric mean with band width factor `4096^(1/16)` so no band mode is off by more than a small factor. Geometry's spectral field integrates each band with eight density reads and stated variance error; out-of-band energy is bounded by the 8 percent residual of the range.
- Total cost: Reviewed and applied. One preparation draws sixteen waves with 128 density reads and retains two flat arrays of 80 numbers; several meshes sharing the prepared field draw no further gusts instead of 16 per mesh.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The mean, shear coefficients and gust tables are copied into the returned field before any `at` read; no reader draws gusts or prepares geometry. A later edit of the declaration cannot affect a bound field, and an undo produces a fresh preparation from current inputs. The field is caller-owned with no global cache; multiple beams or plates can share it for arbitrary seconds and order.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IField.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`at` is implemented by the prepared field from `src/internal/wind/prepareWindField.ts#prepareWindField`. It returns the air velocity at a caller-supplied world point and film second, combining the prepared mean, power-law shear at that height and gust sum along the wind; no branch names a scene or subject.

Physics owns the wind velocity law; the caller supplies a point and time. The read is a closed-form vector evaluation and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Steady wind sums no gusts; uniform wind takes no power; at and below height zero where shear leaves no wind, the read returns zero before evaluating phase or cosine. Still air returns a zero vector.
- Animation separation: Reviewed and applied. The velocity is a closed form; no dynamics simulation starts, no pose is overridden, and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. The air takes no motion from bodies and couples no shared frames.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One point at one instant is read.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and inapplicable. The prepared trigonometric sum is evaluated directly with deterministic Geometry functions; no curve is fitted or interpolated across time.
- Total cost: Reviewed and applied. A read evaluates sixteen cosines and returns one vector; a new second computes sixteen phases once and keeps them for later points of that second, so p points at one second cost 16 phases rather than 16p.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads use the prepared coefficients and allocate only the returned vector. The last second's phases are cached inside the field owner and recomputed for a different second, identified by exact time; the point is read before phases are touched so vertex getters cannot disturb them. No global cache exists and reads at arbitrary order reproduce the same velocities.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.sway

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`sway` prepares the bend response of a drilled tapered cantilever through `src/internal/wind/prepareBeamSway.ts#prepareBeamSway`, using `src/internal/wind/measureBeam.ts#measureBeam` and the damped-mode response of `src/internal/wind/respondBeamMode.ts#respondBeamMode`. It accepts the caller's beam geometry, material, damping ratio, base position and rest direction plus a prepared field, and returns the tip displacement, turn function, axis and peak turn with findings. Every number is the caller's and no branch names a plant or subject.

Physics owns the beam load and reduced-mode response law; the caller supplies the beam and wind. The operation prepares a closed-form sway reader and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A beam with no load returns zero displacement and turn and reads no wind; a steady wind is solved once for the static bend and copied for each second; gusts are prepared once into a small table shared by all seconds.
- Animation separation: Reviewed and applied. Static bend and one damped-mode oscillation are closed forms; no time-stepping simulation starts, no authored pose is overridden, and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Each beam is bent independently by the prescribed wind and does not alter the wind or another beam, so each beam is a group of one.
- Clearance pruning: Reviewed and inapplicable. No candidate pairs or spatial queries occur.
- Continuous clearance: Reviewed and inapplicable. No surface pair is compared.
- Geometric refinement: Reviewed and inapplicable. No root or bisection iterations run; the stated reduced law is evaluated directly.
- Approximation: Reviewed and applied with stated limits. The tip turn under slope s is bounded by s^3/2 radians for a load that keeps its direction, and 3 s^3/2 for a press that turns with the tip; per ratio r the turn error is r s^2/2 or 3 r s^2/2. Uneven loads are bounded between the weakest and strongest even metre load. One tip-mass mode is never faster than the bare beam and is about 0.49 of a cylinder's first rate; light plates and taper swing omit a proven bound, and the contract names those unbounded cases. Slopes of one or more are warned as outside the law.
- Total cost: Reviewed and applied. Preparation answers each gust once into its coefficients; a new second evaluates sixteen cosines per beam, and a prepared field shares its gust table across all beams instead of redrawing per beam.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The beam section, mode and gust coefficients are prepared once and shared by every read of that sway reader; a prepared field hands over its gust table without redrawing. Reads change nothing that another read uses, so order of seconds does not matter. Findings are attached to the result at preparation and no global cache exists.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IBend.angle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`angle` is implemented by the bend object returned from `src/internal/wind/prepareBeamSway.ts#prepareBeamSway`. Given a ratio of the beam length from base to tip, it returns the turn in degrees along the beam at that second; a ratio outside [0,1] throws `RangeError`. Any beam is read by the same formula and no branch names a subject.

Physics owns the spatial turn profile of the reduced bend; the caller supplies a ratio. The read is a geometric evaluation and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The ratio range is checked first; a beam with no load returns zero without evaluating the taper; only requested ratios are calculated.
- Animation separation: Reviewed and applied. The turn profile is closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One beam is read with no coupling group.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied with the same reduced-beam bounds as `sway`: the linear-beam slope `(1-u^3)/taper` is evaluated directly without fitting, the tip error bounds propagate to ratio r as r s^2/2 or 3 r s^2/2, and no bound is claimed for swing along the beam or for unbounded plate/taper cases.
- Total cost: Reviewed and applied. One call takes two quotients, a few products and one arc tangent regardless of gust count; asking n ratios through `sway` again would re-sum gusts n times.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The taper and load coefficients are prepared with the bend; each ratio evaluation prepares nothing and owns no mutable state. An out-of-range ratio refuses before calculation, and no cache exists.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.plates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`plates` forwards the caller's beam, wind declaration or prepared field and findings collector to `src/internal/wind/preparePlateSway.ts#preparePlateSway`. It reduces the tip turn of `sway` into shader-usable plate fields: mean velocity, direction, shear, slope, gust harmonics and peak turn, with wind and beam findings beside the result. Values come from the caller's beam, wind and height; no branch names a subject.

Physics owns the beam and gust reduction law; the caller supplies the beam and wind. The result is data for evaluation, not an animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The answer is prepared once per beam kind, not per plate; still and steady air produce no gust harmonics; a custom field is sampled for its steady representation.
- Animation separation: Reviewed and applied. The reduction is algebraic from the prepared field and beam; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. Each plate turns alone with the prescribed wind and does not affect another plate or the air; each plate is a group of one.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. No surface clearance is asserted.
- Geometric refinement: Reviewed and inapplicable. No bisection or root search runs.
- Approximation: Reviewed and applied with the same bounds and unbounded cases as `sway`; the numbers restate the law without a new fit. A beam carrying plates that are not light relative to it has no proven swing bound, as stated by the beam contract.
- Total cost: Reviewed and applied. One beam kind takes one pass over the sixteen gusts; evaluating `sway` once per plate would answer 16 times per plate. A prepared field supplies its gust table without redrawing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned fields own their numbers; the prepared field's gusts and the beam's reduction are prepared once and not rebuilt per read. Findings for wind and beam are attached to the result beside warnings, and a new preparation clears older faults. No global cache exists.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IPlates.peak

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`peak` is implemented by the plates object from `src/internal/wind/preparePlateSway.ts#preparePlateSway`. Given a height, it returns the greatest turn in degrees of any plate whose rest midpoint is no higher than that height; under a uniform wind the height is not read and the prepared bound is returned directly. Values come from the caller's beam and wind and no branch names a subject.

Physics owns the turn bound; the caller supplies a height or omits it. The read is a bound evaluation and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Without shear or without a turn the prepared number is returned without a power or arc tangent; only a shear-varying call reads the height.
- Animation separation: Reviewed and applied. The bound is closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One scalar bound is read with no coupling group.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. It bounds a turn, not a distance.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. All gusts are taken to push together so the bound overestimates the turn except for floating rounding; the bound evaluation is a fixed number of operations on positive values and stays far below the shader's 32-bit positional resolution.
- Total cost: Reviewed and applied. A read takes at most one power and one arc tangent, where a bound recomputed from sixteen gusts per mesh would sum sixteen terms per mesh. The gust sum is prepared once by `plates`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sum of gust magnitudes is prepared once and shared by `peak` reads; the bound keeps its own numbers so edits of the returned fields do not alter it. Reads prepare nothing, and no cache or finding of its own exists.

- satisfied: true
