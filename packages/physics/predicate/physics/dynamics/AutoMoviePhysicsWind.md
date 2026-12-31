# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`readWind.ts` and `prepareWindField.ts` in `src/internal/wind` prepare the velocity of the air from a stated mean, an optional shear by a power law (NREL/TP-5000-60429, equation 4-2) and optional gusts of the Kaimal spectrum in sixteen bands. A share whose numbers mean nothing is left out and told. Any wind is read alike, and no branch knows a particular scene.

Physics owns wind loads, so the law of the air belongs here. Every share of the preparation enters the velocity of `at`, the bound `peak` or the gusts that `sway` and `plates` answer. `packages/render/src/internal/wind-bend/prepareWindBend.ts` prepares the caller's wind once for all bending meshes of a call, hands it to `plates` for each kind of beam and writes what could not be read on the faults of the meshes. Forces of a staged stream take the same growth and gusts from `prepareWindShare.ts` through `src/internal/influence/prepareStream.ts` and need no velocity field.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Gusts are drawn only for a moving wind of positive intensity. In `prepareWindField.test.ts`, "allocates no mode buffers for still air, steady flow or zero intensity" states none without gusts and some with them, and "draws zero waves for still wind or zero intensity and never re-reads seed during evaluation" counts the draws. `drawGusts.ts` asks Geometry for spatial waves alone. The gusts travel with the mean, so no dispersion law is stated or evaluated for them.
- Physical response: Reviewed and applied. The field is a closed form and starts no simulation.
- Coupling: Reviewed and inapplicable. The air is prescribed and takes nothing back.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. No surface is compared.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied to the spectrum. Sixteen waves stand for its variance between a 64th and 64 times the length. That range holds `(1 + 6/64)^(-2/3) - (1 + 384)^(-2/3)`, 92 percent of the whole, so at most 8 percent belongs to longer or shorter gusts. All amplitudes are then scaled to the stated intensity. A band spans a factor of `4096^(1/16)`, 1.68, and its wave has the geometric mean of the band, so no gust of a band is shorter or longer than its wave by more than a factor of 1.3. Geometry integrates each band with eight reads of the density, and `packages/geometry/predicate/random/AutoMovieGeometrySpectralField.md` bounds the error below 1e-8 of the variance of the band. In `drawGusts.test.ts`, "gives the waves together the stated deviation, whatever the seed" covers the intensity, and "shares the variance between the waves as the spectrum of Kaimal does between their bands" compares each band with the closed integral. The focused Kaimal band comparison passed.
- Total cost: Reviewed and applied. One preparation draws sixteen waves with 128 reads of the density and keeps two flat arrays of 80 numbers together. A wind prepared for each of `m` meshes would draw `16m` waves. The counts are read from the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The wind is read and its gusts are drawn before any read of `at`, `sway` or `plates`, and those draw none. The mean is copied, so a later edit of the statement does not reach a bound field, and a new preparation depends on its statement alone. There is no global cache. `prepareWindShare.ts` owns the growth with the height and the swell of the gusts for this field, for `plates` of a stated wind and for the streams that push bodies. `prepareWindShare.test.ts` compares the air with a stream in "gives the air and a stream one factor in any order of the seconds" and passed the focused check.

One prepared wind can serve any number of beams. `windBend` of a model instance prepares it again for each instance, which its caller would have to share for a shot with many plants.

"shares one gust table across %i spatial readings" and "shares one prepared wind field across multiple beams without redrawing gusts" count one table and one draw. "preserves bound velocities and bends across gust and damping edits and undo" in `prepareBeamSway.test.ts` compares edits with fresh preparations.

"draws the gusts once for %i meshes in one wind" in `packages/render/src/internal/wind-bend/prepareWindBend.test.ts` counts the draws for three and six meshes against a preparation for each mesh. The focused mesh comparisons passed at both sizes.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IField.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/wind/prepareWindField.ts` gives the velocity of the air at any world point and second from the prepared mean, shear and gusts. No branch knows a particular place.

The velocity of the air follows from the law of the wind, which Physics owns. The result is one world vector, and the read makes only what enters it: the growth at the height of the point and the swell of the gusts at its place along the wind. `sway` and `plates` read `at` of a field that the caller made. Of a prepared wind they take the gusts themselves, since the answer of a mode needs each gust and not their sum. Forces of a staged stream take the same factor from `prepareWindShare.ts` through `src/internal/influence/prepareStream.ts`, so the law is written once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A steady wind sums no gusts, and a uniform one takes no power. Where shear leaves no wind, at the ground and below, the read ends before a phase or a cosine. "applies square-root shear and keeps calm and uniform fields bounded" covers the zero there for a steady wind.
- Physical response: Reviewed and applied. The velocity is a closed form and starts no simulation.
- Coupling: Reviewed and inapplicable. The air takes nothing back.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One point at one instant is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and not used. The prepared sum is evaluated as it is, with the deterministic functions of Geometry.
- Total cost: Reviewed and applied. A read takes sixteen cosines and gives one vector, and a new second takes sixteen phases. So `p` points at one second take 16 phases where a read without the kept ones takes `16p`. "writes one phase per mode for %i points at each new time" counts them at two sizes.

"grows by the power of the height for the air and for a stream, and leaves none at the ground" in `prepareWindShare.test.ts` expects 0 there for a gusty wind too, and "writes one phase per mode for %i points at each new time" now counts no phase for such a read at a new second. Both focused checks passed. The read at ground level wrote zero phases for a new second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads take the coefficients that `prepare` made and draw nothing. The phases of the last second are kept in the field and made again for another second, which the exact time tells. The point is read before the phases are touched, so a read inside its getters cannot disturb them. Each read returns its own vector, and there is no global cache.

"matches direct sampling in any point/time order when caching per-second gust phases" and "does not borrow another second's phases through a nested point read" compare reads with fresh fields. Both focused checks passed.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.sway

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/wind/prepareBeamSway.ts` gives the bend of a tapered elastic beam that is held at its base, by its first damped mode about the mean load (Habel, Kusternig and Wimmer 2009, sections 4.1, 4.2 and 5.2). `measureBeam.ts` takes the section moment and the stiffness at the tip from `src/internal/beam-mechanics`. Numbers without a meaning, an assumed drag, the steady reading of a field that the caller made and a wind that can bend the tip to a slope of 1 are told. All numbers are the caller's, and no branch knows a particular plant.

The load of a wind and the answer of an elastic beam to it are physical laws, so Physics owns them. The caller states the beam, its base and direction and the wind, and receives the place of the tip, the turn along the beam, its axis and a bound for every second. The section, the load, the mode and its answer to each gust all enter these. `plates` restates the same law for many plates in a shader, from the same `measureBeam.ts` and `respondBeamMode.ts`. A beam that a rig declares on a joint is moved by the simulation of loose parts, and Kinematics gives it a spring in `packages/kinematics/src/internal/rig-making/modelSprings.ts`, so its response is another one and is not calculated here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A beam that no load bends reads no wind, which "reads no custom velocity for %i zero-drag bends" counts. A steady wind is solved once and its bend is copied for each second.
- Physical response: Reviewed and applied. The static bend and the answer of one damped mode are closed forms, so no time is stepped and no simulation starts.
- Coupling: Reviewed and applied. The wind bends each beam alone, and no beam changes the wind, so each beam is a group of one.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. No surface is compared.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed. The stated law is evaluated without a fit or an interpolation. It is itself a reduced one, and its JSDoc names each reduction with its bound or as unbounded. At a slope `s` below 1 the turn of the tip errs by at most `s³ / 2` radians for a load that keeps its way, and by at most `3 s³ / 2` where the wind blows square to the beam at rest and the press turns with it. Under a wind aslant to the beam only the first bound holds. `tellSteepBend.ts` warns from a slope of 1 on. Every part of a load turns the tip the same way, so the static slope under an uneven one lies between those of even loads as weak as its weakest and as strong as its strongest metre. The load is linear in the gusts, which leaves out at most `g²` of the mean load, where `g` is the sum of the gust amplitudes, and `intensity²` of it on the mean. One mode stands for all: for a bare cylinder and a gust whose rate is `x` times that of the mode, with `x` up to 1, the answer errs by at most `2.11 e(x)` of the static one, where `respondBeamMode.ts` states `e`. For faster gusts, for the swing of a taper and for plates that are not light, no bound is known and none is claimed. The mode has the whole mass at the tip, so its rate is never above the first rate of the bare beam, and it is 0.49 of it for a cylinder. Plates lower the true rate, but their mass is not declared, so the rate is not corrected.
- Total cost: Reviewed and applied. Preparation answers sixteen gusts once into 48 numbers, and a second takes sixteen cosines. For `b` beams in one field, 16 gusts are drawn instead of `16b`. These are source counts. `src/internal/wind/prepareBeamSway.test.ts#sways in gusts by the stiffness, the mass and the mode that the law writes out` compared the turns halfway along and at the tip, both nonzero components of the tip displacement, and the axis with the earlier section moment and frequency formulas. A cylinder, a tapered beam and a thin stalk passed at 0, 0.7, 3.1 and 9.4 seconds within 1e-12 relative error. This checks agreement with the earlier model. Its distributed-mass error is separate.

In `prepareBeamSway.test.ts`, "tells a field without a density and takes the air for it" and "warns of a wind that can bend the tip to a slope of 1, and not under shear, where the height decides" cover `sway` and `plates` on both sides of that limit. In the same file, "turns within s³ / 2 of a bent beam under a load that keeps its way, and within 3 s³ / 2 under a press that turns with it" compares the turn with an integrated bent beam, and "holds the static slope of an uneven load between those of its weakest and its strongest metre" covers the second bound. In `respondBeamMode.test.ts`, "keeps the answer of a cylinder with all its modes within the stated share for gusts up to its own rate" and "is never faster than the bare beam, and falls further behind it the more the beam thins towards its tip" cover the mode. All six focused cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The beam, its axes and its answer to each gust are prepared once, and a prepared field hands over its gusts without a new draw. Reads change nothing that another read uses, so their order does not matter. Findings are told at preparation and stand beside the reader. There is no global cache.

"keeps the prepared gust phase during out-of-order reads" and "preserves bound velocities and bends across gust and damping edits and undo" compare reads with fresh ones. Both focused checks passed.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IBend.angle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/wind/prepareBeamSway.ts` gives the turn of the beam in degrees at a ratio of its length, from the taper and the load of that second. A ratio outside 0 to 1 throws a `RangeError`, as the JSDoc states. Any beam is read by the same formula.

The turn along the beam follows from the load and the taper of this bend, so it belongs to the operation that prepared them. A bend is a shape and not one number, and the turn at each ratio tells it with `axis`. Only the ratios that are asked are calculated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A beam without a load gives 0 after the check of the ratio, and nothing is calculated for ratios that are not asked.
- Physical response: Reviewed and applied. The slope of the tapered beam is a closed form.
- Coupling: Reviewed and inapplicable. One beam is read.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed. The slope `(1 - u³) / taper` of the linear beam is evaluated without a fit, where `u` is the rest of the length over the local radius. No part turns further than the tip, so the bent beam keeps at least `cos(s)` of the moment at every place under a load that keeps its way, and `cos³(s)` where the press turns with it, with `s` the slope of the tip. At a place of the slope `r` the turn therefore errs by at most `r s² / 2` or `3 r s² / 2`, as `tellSteepBend.ts` and the JSDoc of `sway` state. An uneven load changes the static slope at every place by a factor between those of its weakest and its strongest metre. The bound of the single mode holds for the tip, and none is claimed for the swing along the beam.
- Total cost: Reviewed and applied. A read takes two quotients, a few products and one arc tangent, whatever the number of gusts. Reading `n` ratios through `sway` again would sum the sixteen gusts `n` times. The counts are read from the source.

"turns within s³ / 2 of a bent beam under a load that keeps its way, and within 3 s³ / 2 under a press that turns with it" in `prepareBeamSway.test.ts` compares the turn at the tip and halfway along with an integrated bent beam. Both locations passed for both load directions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The taper is prepared with the beam and the load with the bend, so ratios along one bend prepare nothing. The bend owns its numbers, and there is no cache.

"bends a cylindrical beam under a uniform crosswind" and "refuses out-of-range length ratios on angle()" in `prepareBeamSway.test.ts` cover the values and the refusal. Both focused checks passed.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.plates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/wind/preparePlateSway.ts` reduces the turn of the tip that `sway` gives to numbers that hold for each plate on one kind of beam, wherever it stands. It takes a stated wind or a prepared field. Findings of the wind and of the beam stand beside the value, with the warning for a slope of 1 where the wind is uniform. Under shear the slope depends on the height, which only `peak` is told. No branch knows a particular plant.

The load and the mode are physical laws, so Physics gives the numbers and Render draws with them. `packages/render/src/internal/wind-bend/prepareWindBend.ts` reads every one: the mean, direction, shear, slope and gusts become the uniforms of the shader that turns the mesh, and the rates of the gusts advance their phases for each picture. The findings become the faults and warnings of that mesh. It asks once for each mesh with the beam that is stated for it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. The answer is prepared for each kind of beam and not for each plate. Still and steady air give no gusts. "reports the steady approximation for a custom field and samples it once" counts one read of such a field.
- Physical response: Reviewed and applied. The reduction is a closed form and starts no simulation.
- Coupling: Reviewed and applied. The wind turns each plate alone.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. No surface is compared.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and not used. The numbers restate the law of `sway` without a fit, and its bounds and its unbounded cases hold for them. A beam with plates that are not light beside it is such a case, so its swing in gusts is a model without a stated error. "turns a plate anywhere by the tip's turn sway gives its beam there" compares them within 1e-9 degrees.
- Total cost: Reviewed and applied. One kind of beam takes one pass over sixteen gusts. A `sway` for each of `p` plates would answer `16p` gusts. "shares one prepared wind field across multiple beams without redrawing gusts" counts one draw for all beams that share a field, and no case counts the answers for many plates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A prepared field hands over its gusts, and Render prepares one for all meshes of a call. The returned numbers are the caller's own, and there is no global cache. "isolates edited plate outputs across %i peak and restored beam reads" compares a shared field with fresh calls after edits and their undo.

The findings reach the reader of the picture. `answerWind.ts` returns errors and warnings side by side, and `prepareWindBend.ts` puts both on the faults of the mesh. An error stands as the reason why the mesh is still or turns by a part of the wind. Each warning is kept under its own axis, so an assumed drag and a slope of 1 or more stand together. Under shear Physics cannot tell the slope beforehand, so Render asks `peak` at the height of the mesh and tells one of 45 degrees or more, which is the same limit. It asks so only under shear, so nothing is told twice. A new preparation clears the older faults first. A mesh that does not turn is told no warning, since no assumption about its beam changes its picture.

In `prepareWindBend.test.ts`, "tells each mesh once what could not be read of the wind and turns it by the rest" and "tells an assumed drag and a steep bend side by side, and takes both back at the next preparation" cover the faults, the second with and without shear. Both focused Render checks passed. Independent review is still open.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IPlates.peak

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/wind/preparePlateSway.ts` bounds in degrees the turn of any plate whose middle is no higher than the given height. The height is read only under shear. It serves every plate of the prepared beam.

The bound follows from the gains of the gusts and the slope of the beam, so it stands beside them and no reader repeats the law. `packages/render/src/internal/wind-bend/prepareWindBend.ts` reads it for any mesh, wind and beam. Without any turn it leaves the mesh as it was, by the turn at the height of the mesh it grows the bounds for culling, and under shear it warns from 45 degrees on.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Without shear or without a turn the prepared number is given.
- Physical response: Reviewed and applied. The bound is a closed form.
- Coupling: Reviewed and inapplicable. One scalar is read.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. It bounds a turn and proves no distance.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and applied. All gusts are taken to push at once, so the bound can only be too great, apart from rounding. That is not enclosed. It comes from some thirty operations on positive numbers and stays below 1e-14 of the turn, far below what the 32-bit places of the shader resolve. "bounds every turn below a height and turns nothing in still air" samples two minutes against the bound.
- Total cost: Reviewed and applied. A read takes at most one power and one arc tangent, where a bound made from the gusts would sum sixteen of them for each mesh. The counts are read from the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The sum of the gusts is made once by `plates`, and reads repeat neither it nor the beam. The bound keeps its own numbers, so edits of the returned ones do not change it. There is no cache and no finding of its own.

"isolates edited plate outputs across %i peak and restored beam reads" compares it with fresh calls. The focused checks passed at both sizes.

- satisfied: true
