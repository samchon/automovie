# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.fitLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the length of a cord between two holds, its whole length and whether the holds required a longer one. Physics owns it because it decides whether an inextensible cord is taut. `fitLength` delegates to `src/internal/cord-mechanics/fitCordLength.ts`, which reads the cord length, both free ends, the separation of the holds and whether the cord stretches. No branch names a cord, and no spatial query runs here because the caller measures the separation.

Three callers with different inputs share it. In `packages/kinematics/src/internal/rig-making/modelCords.ts` a straight line gives the distance of its ends and a guided line its tight length from `AutoMovieGeometryModel.layLine`. In `packages/kinematics/src/internal/rig-making/partCords.ts` each stretch of a limp part between two holds gives its length along the centreline, without free ends. The lines use `short` and `left` for the conflict finding and `free` and `whole` for density, curvature and division. The part passes `free` to the catenary.

Negative lengths give one finding each in input order, and an unrepresentable sum gives one. `rigProperty` places them at the declaration, and only that line or part is refused. This follows from source. `src/internal/cord-mechanics/fitCordLength.test.ts#rejects negative, non-finite and overflowing fitLength and density inputs` states the ordered findings, also for combined faults, and has not run on this implementation. A case that refuses one line and keeps another is unwritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each call makes four sign checks, two subtractions and one comparison with the allowance. Only a short cord adds its three parts, and an invalid one makes no subtraction.
- Physical response: Reviewed and not applicable. The operation compares lengths at rest and starts no simulation.
- Coupling: Reviewed and not applicable. One cord is read and no reaction passes to another body.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. The separation belongs to one pose.
- Contact and convergence: Reviewed and not applicable. The comparison is direct and has no rounds.
- Approximation: Reviewed and applied. A held length within a relative 1e-9 of the separation becomes the separation. A cord with the relative slack `s` stays within the ellipse about its anchors, whose half width is `√(s / 2)` of the separation. The change therefore moves it sideways by at most 0.0023% of the separation, below the spatial limit of 0.5%.
- Total cost: Reviewed and applied. The cost is constant. Without the allowance, one rounding step of slack makes a vertical line hang folded, and a deviation `d` then allows pieces of `2 d`. A taut line of 10 m with a deviation of 1 mm would get 5000 pieces. With the allowance it has no curvature, so the bending rule gives at most 32. A guided line that is found taut is laid again without slack, which happens only for a length that exceeds the tight one within the allowance.

These bounds follow from the source and the geometry. `src/internal/cord-mechanics/fitCordLength.test.ts#only a stretchable positive span can be shorter than its anchor separation` checks short, stretched and exhausted lengths and has not run on this implementation. Cases below, at and above the allowance and the piece count of a vertical line are unwritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because each line and each held stretch is fitted once while the rig is made, with its own inputs. The callers pass the same `free` and `whole` to the later calculations and do not subtract the ends again. The function reads only its arguments and keeps nothing, so an edit or its undo gives the values and ordered findings of a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` compares an edit and its undo with fresh calculations. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the mass per metre of an unstretched cord, `(mass + spread) / length`. `density` delegates to `src/internal/cord-mechanics/cordDensity.ts`, which validates through `src/internal/findings/measureProperty.ts`. The caller supplies both masses and the length, and nothing in it depends on the kind of cord.

`modelCords` gives the mass of a straight or guided line and uses the result for the bending length and the loose cord. `partCords` asks twice. The first request spreads all carried mass over the centreline and serves the bending length. The second spreads only the mass that has no solid over the pieces and serves the loose cord.

Each invalid input gives a finding, which the callers place at the declaration while refusing only that line or part. This follows from source. `src/internal/cord-mechanics/fitCordLength.test.ts#rejects negative, non-finite and overflowing fitLength and density inputs` states the ordered findings, also for combined faults, and has not run on this implementation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A valid call makes one addition and one division. An invalid one makes no division.
- Physical response: Reviewed and not applicable. The value is a material property and starts no simulation.
- Coupling: Reviewed and not applicable. The masses of one cord are added.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The formula is direct.
- Approximation: Reviewed and not applicable. The law is evaluated as stated, with two roundings. A positive mass whose density rounds to zero and a density beyond the range give a range finding. So do two masses whose sum is not representable, because the cord then has no representable mass.
- Total cost: Reviewed and applied. The cost is constant and occurs at most twice for a cord while the rig is made. The descriptors for the findings are allocated on each call. A separate path without them was rejected because it would state the domain checks twice to save a fixed allocation outside playback. There is no larger control to compare, because the law needs both operations.

This follows from source. The case named above covers a density and a mass beyond the range and has not run on this implementation. A density that rounds to zero has no case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because two operations cost less than a stored entry. The two requests of `partCords` differ in mass and length, so neither repeats the other. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.divide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the number of segments along each span and the number of distinct particles. `divide` delegates to `src/internal/cord-mechanics/divideCord.ts`, which reads the spans, the segment length for bending and one limit for all spans or for each. The same rule serves open, closed and held cords with any number of spans.

`modelCords` and `partCords` pass the particle count to `cordPointsFit` before they allocate points, so an excessive count becomes a finding. Straight lines and limp parts give the spans that they hold, and the free end of a line has no deviation limit because it hangs straight.

For a line over guides `modelCords.layGuided` passes every contact and free stretch that `AutoMovieGeometryModel.layLine` lays, each with its own length and limit. The slack stays in the stretches that take it, and a contact has at least two segments. The model draws its line from the same internal pass, `packages/geometry/src/internal/model-lines/layCourse.ts`.

This follows from source. A slack line over guides has no case that compares the counts with the laid pieces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One pass checks the `n` spans and one counts them, with one quotient for each. No particle is created. An invalid input skips the second pass.
- Physical response: Reviewed and not applicable. The division precedes any simulation.
- Coupling: Reviewed and not applicable. The spans of one cord share only their particles at the holds.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The count is a quotient rounded up.
- Approximation: Reviewed and applied. Each segment is at most the stricter length, except that a rounded quotient can leave it longer by a relative 1.2e-16, far below every spatial limit. A held cord keeps an interior point and a ring three points, so either can bend. A quotient beyond the range gives an infinite count, which `cordPointsFit` refuses.
- Total cost: Reviewed and applied. Time and storage grow with the number of spans and not with the number of particles. A limit for each span avoids needless particles in the solver. A line of 1 m between holds with two free ends of 5 m, a deviation limit of 0.02 m and the bending rule of a limp cord gets 15, 50 and 15 segments. One common limit would give 250, 50 and 250.

These counts follow from the source. `src/internal/cord-mechanics/divideCord.test.ts#a free span bends even when there are no overhangs` and `src/internal/cord-mechanics/divideCord.test.ts#a ring counts its seam once and an open cord counts both ends` state expected counts. `src/internal/cord-mechanics/divideCord.test.ts#reports each invalid segment bound and span length in input order` and `src/services/AutoMoviePhysicsCordMechanics.test.ts#rejects an empty path or a nonpositive division length` state the findings, also for a list of the wrong length. None of the four has run on this implementation. The counts of several held spans and of separate limits have no case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because each cord is divided once while the rig is made. The callers read the returned counts for the points, the holds and the reported error and do not divide again. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.catenaryCurvature

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result bounds the greatest curvature that a limp cord has between two anchors at rest. `catenaryCurvature` delegates to `src/internal/cord-mechanics/catenaryCurvatureBound.ts`, which reads both anchors, the length and the direction of gravity. The law holds for any inextensible cord without bending stiffness.

`modelCords` uses the bound for a straight line, and `partCords.hanging` folds the bounds of all held stretches of a limp part with the bend of its centreline. The part takes each length from `fitLength`, so rounding neither refuses nor folds a straight stretch. Both omit gravity, and the assumed vertical axis is reported. It is the only warning of the operation, so a caller with several spans keeps the first and drops the others without loss. Errors of every span are kept. `src/services/AutoMoviePhysicsCordMechanics.test.ts#distinguishes missing gravity, impossible spans and taut or folded limits` covers the findings and has not run on this implementation.

`modelCords.layGuided` asks once for each free stretch that `AutoMovieGeometryModel.layLine` lays, with its own ends and length. Geometry can turn the plane of a stretch about its chord to clear a tilted guide. That keeps the shape, so the bound still holds.

Where `fitLength` finds a guided line taut although its length exceeds the tight one, `layGuided` lays it again without slack. Each stretch then has exactly the distance of its ends, so rounding does not make a vertical stretch count as folded.

This follows from source. A guided line with a vertical stretch and a length one representable step above the tight one has no case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid, taut and folded cords return after the distances are measured and evaluate no catenary. A slack cord evaluates one quartic root and one logarithm for its vertex. A root above one adds one refining logarithm. Beyond a slack ratio of 2^52 four logarithms replace the root and its refinement. Only a cord whose vertex lies outside it adds one exponential.
- Physical response: Reviewed and applied. The rest shape follows from the catenary equation in closed form. No simulation and no root search starts.
- Coupling: Reviewed and not applicable. One span hangs between two given anchors.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. The cord is at rest.
- Contact and convergence: Reviewed and applied. The refinement is one fixed step. `asinh(r u)` increases in `u`, so a step from an upper bound stays above the root, and the smaller of start and step is kept.
- Approximation: Reviewed and applied. The start is the root of the quartic part of `sinh(u) / u`, which bounds the exact root from above. Beyond a slack ratio `r` of 2^52 the start is `2 ln r`, and the step then leaves `sinh(u) / u` below `2 r`. Slack, horizontal span and vertex position are each rounded toward a greater curvature, and `OUTWARD` covers the remaining roundings that its comment counts. A horizontal span within its rounding error counts as folded. A length equal to the measured separation counts as taut. The slack hidden in that rounding is at most a relative 9e-16, which moves the cord sideways by at most 2.2e-8 of the separation.
- Total cost: Reviewed and applied. In the common range the two refinements cost two logarithms and one exponential for a span and save particles in every step of the solver. A level span with `√(L² - v²) / w = 100` has the root 7.28. The quartic gives 9.97 and the step 7.60, which allows 13% fewer pieces for a small deviation. A cord of 1.01 m over a rise of 1 m and a span of 0.1 m bends by 9.9 per metre at its lower end, against 30 at a vertex that it does not contain, which allows 43% fewer.

These bounds and counts follow from the derivation in the source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#bounds catenary vertex curvature and reduces sagitta error quadratically with segment length` compares a level cord with its exact catenary, and `src/services/AutoMoviePhysicsCordMechanics.test.ts#matches exact circular-arc sagitta and exact inverse chord length at large p*kappa` checks scaling at 1e-200 and 1e200 metres. `src/services/AutoMoviePhysicsCordMechanics.test.ts#keeps directions, slack and material scales when intermediate values lose range` puts the bound for a slack ratio of 1e350 into the catenary equation. It accepts no curvature below the true one, which is 1.6266e53 per metre there, and at most the excess `ln 2` that the start `2 ln r` allows. The implementation gives 1.6280e53 by hand calculation. None of the three has run on this implementation. Cases with the vertex outside the cord and with tilted gravity far from the origin are unwritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because every span has its own anchors and length and is bounded once while the rig is made. Separation, slack and root are each computed once within the call. The caller has measured the same separation for `fitLength`. The operation measures it again with one `hypot`, because accepting it as an input would allow a separation that contradicts the anchors.

The function reads only its arguments and keeps nothing, so an edit or its undo gives the value and ordered findings of a fresh call. Playback never calls it. `src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the length `(B / (λ g))^(1/3)` over which a heavy elastic rod bends under its own weight. `bendingLength` delegates to `src/internal/cord-mechanics/elastogravitationalLength.ts`, which admits the measurements of a rod and reads the law from `src/internal/cloth-properties/cantileverBendingLength.ts`. Sheets read the same statement with their own units.

`src/internal/cord-mechanics/cordPieceLengthForBending.ts` needs the length to divide a cord and is its production reader. Straight lines, guided lines and limp parts reach it with their own rigidity and density. No production source calls the public operation directly. It publishes the same function without a second calculation.

This follows from source. Results through `modelCords` and `partCords` have not been observed on this implementation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A valid call evaluates the law once. A limp cord returns zero without a root, and an invalid input evaluates nothing.
- Physical response: Reviewed and not applicable. The value is a length scale and starts no simulation.
- Coupling: Reviewed and not applicable. One material is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The root is evaluated directly.
- Approximation: Reviewed and applied. One power evaluates the law where all three inputs lie between 2^-340 and 2^340. Outside that range `cantileverBendingLength` rounds the exact quotient of the inputs once, after removing a power of eight. An unbounded density or gravity gives zero and a length beyond the range gives infinity, and both are refused. The rounding of `1 / 3` as an exponent leaves a relative error that grows with the logarithm of the operand and stays far below the 0.5% limit for a size.
- Total cost: Reviewed and applied. The direct range takes one product, one quotient and one power and allocates only the result. The exact quotient costs more and serves only extreme magnitudes. Three separate roots, the former fallback, were rejected because each rounds and because they stated the law a second time.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#computes Euler-Bernoulli elastogravitational length and rescales consistently by units` compares a hand-derived length and its scaling, and `src/services/AutoMoviePhysicsCordMechanics.test.ts#reports independent property errors and keeps zero rigidity distinct` covers extreme scales and ordered faults. Neither has run since the law moved to the shared statement. Both sides of its direct range have no case for a rod.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because each cord has its own rigidity and density. `cordPieceLengthForBending` reads this result with its findings and does not repeat the root. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForBending

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the segment length that places the requested number of pieces in one bending length, and at least the whole length over the cap. `pieceLengthForBending` delegates to `src/internal/cord-mechanics/cordPieceLengthForBending.ts`. Rigidity, density, gravity, length and both counts belong to the caller.

`modelCords` asks for straight and guided lines and `partCords` for limp parts under their carried mass. They omit both counts, so each cord carries two warnings that name the assumed counts. They pass the length to `divide`, which takes the stricter of it and the deviation limit, so the cap never overrides a stated deviation.

This follows from source. `packages/kinematics/src/internal/rig-making/modelCords.test.ts#locates assumed counts and gravity and isolates a refused line` checks the warnings through the rig and has not run on this implementation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A call evaluates one bending length, two quotients and their maximum. Findings are built only for omitted counts or faults.
- Physical response: Reviewed and not applicable. The division precedes any simulation.
- Coupling: Reviewed and not applicable. One cord is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The formula is direct.
- Approximation: Reviewed and applied. The defaults of 2 pieces for each bending length and 32 pieces for the whole are sampling conventions and bound no error, as the source states. The callers report the error of the division separately through `chordError`.
- Total cost: Reviewed and applied. The cost is constant and occurs once for each cord while the rig is made. The cap bounds the work of the solver. A limp cord without a deviation has a bending length of zero and would otherwise have no finite division. With the cap one held span gets at most 32 pieces.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#reports each default count and rescales explicit bending pieces` covers the defaults and scaling and has not run on this implementation. The change from the bending length to the cap has no case on both sides.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because each cord is sampled once while the rig is made. The bending length comes from `elastogravitationalLength` with its findings and is evaluated once. The function reads only its arguments and keeps nothing, so an edit or its undo gives the value and ordered findings of a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation. A case that softens a cord alone and requires no longer piece is unwritten.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.chordError

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result bounds how far a straight segment misses the piece of a curve that it replaces, where the curvature is nowhere greater than the stated one. `chordError` delegates to `src/internal/cord-mechanics/chordDeviationError.ts` and reads only the curvature and the length of the piece.

`modelCords` reports it for the longest piece of a straight line. `partCords` passes the greatest length of a piece along the centreline. The distance between its points would not do, because a piece of a coil that holds a whole turn has nearly no chord.

`modelCords.layGuided` asks for each contact and free stretch that `AutoMovieGeometryModel.layLine` lays, with its own curvature and piece length. It adds the share of the deviation that it reserves for the places where a slack line leaves its guides.

An arc that the slack adds can meet the tight arc on the same guide at an angle, where the guides are balls or have skew axes. `packages/geometry/src/internal/model-lines/joinCourse.ts` publishes such arcs as separate contacts, so no piece crosses the corner and the inverse radius bounds the curvature of every contact. Arcs that agree in direction within 1e-9 radians are joined. That adds at most a quarter of a nanometre for each metre of a piece.

`chordError` bounds the miss from the curve that Geometry has laid. Geometry owns the accuracy of that curve. Where a stretch reports no `unmet`, each place at which the line leaves a guide lies within a sixteenth of the reserved share of an exact one, measured along the guide. Between two guides `packages/geometry/src/internal/model-lines/departuresWithin.ts` derives this for both places together. The line leaves along the guide, so such an error moves the curve only in second order. That the reserved share covers this movement is shown to leading order and not by a certified bound. Where a stretch reports `contact`, `layGuided` says that the pieces can miss by more.

This follows from source. Cases for a slack line over guides, also with skew axes, and for a coil of many turns are unwritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A straight cord, a folded corner and a piece of at least the diameter return without a square root. Every other valid call evaluates one.
- Physical response: Reviewed and not applicable. The value is a distance on a circle and starts no simulation.
- Coupling: Reviewed and not applicable. One piece is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. The error belongs to one shape.
- Contact and convergence: Reviewed and not applicable. The formula is direct.
- Approximation: Reviewed and applied. The source proves that the circular sagitta bounds the miss of any piece of that length whose curvature stays within the stated one. It is evaluated without subtracting nearly equal lengths. Its slope is unbounded where the piece reaches the diameter, so the ratio is rounded up before the square root and the result after it. The bound is as good as the curvature it is given. For a limp part Geometry's `cordWay` measures the bend from the corners of the centreline. That is never below the curvature of a circle through them, but a mean over two sides where the curvature varies between corners.
- Total cost: Reviewed and applied. At most one square root is evaluated, and a representable result allocates only itself. Measuring the miss at `n` places of the curve would cost `n` evaluations of the curve and still prove no bound.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#matches exact circular-arc sagitta and exact inverse chord length at large p*kappa` compares a semicircle and a chord of 0.8 on a radius of 0.5 with hand-derived values, and `src/services/AutoMoviePhysicsCordMechanics.test.ts#handles taut, folded, straight, and zero-length edge cases` covers the limits. Neither has run on this implementation. Values next to the diameter and an unbounded piece of a straight cord have no case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because a straight line or a part asks once, and a guided line once for each contact and free stretch. The curvature comes from the same calculation that gave the limit and is not derived again. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.pieceLengthForDeviation

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the longest segment whose error stays within a stated deviation. `pieceLengthForDeviation` delegates to `src/internal/cord-mechanics/chordPieceForDeviation.ts` and reads only the curvature and the deviation. A straight cord has no limit, and neither has a cord whose deviation is unbounded.

`modelCords` and `partCords` call it only for a stated deviation and pass the result to `divide`. A piece of that length along the curve keeps the deviation too, so a limp part may divide its centreline by it.

`modelCords.layGuided` takes one limit for each contact and free stretch that `AutoMovieGeometryModel.layLine` lays. For a slack line it first subtracts the sixteenth of the deviation that it gives to the places where the line leaves its guides.

Arcs that meet at an angle on one guide are separate contacts, as the answer of `chordError` on ownership describes. The limit of each contact and stretch therefore keeps the deviation of `IAutoMovieModelLine.deviation` against the curve that Geometry has laid. The same answer states how near that curve is to the exact one. `layGuided` does not call the deviation kept for a line with a stretch that reports `unmet`. It then says that the pieces are made for the deviation and why they can miss by more.

`modelCords` takes an infinite deviation as one that is not stated, for straight and guided lines, so the share is only subtracted from a finite one. `partCords` passes an infinite deviation on and gets no limit.

This follows from source. A slack line over guides has no case with a stated deviation, finite or infinite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A straight cord, an unbounded deviation and a deviation of at least the radius return without a square root. The callers make no call where no deviation is stated.
- Physical response: Reviewed and not applicable. The value is a length on a circle and starts no simulation.
- Coupling: Reviewed and not applicable. One curvature is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. The error belongs to one shape.
- Contact and convergence: Reviewed and not applicable. The inverse is direct.
- Approximation: Reviewed and applied. The sagitta formula is inverted in closed form and the length is rounded down, so its error does not exceed the deviation. Where the quotient leaves the normal range, separate roots replace it. Below the smallest normal length, 2^-1022 m, rounding down is not kept, as the declaration states.
- Total cost: Reviewed and applied. The normal range takes one square root and extreme magnitudes take three. A search for the length through `chordError` would take one square root for each trial.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#handles taut, folded, straight, and zero-length edge cases` checks an unbounded deviation for a straight, a curved and a folded cord, and the round trip within a relative 1e-6, which would not reveal a small excess. `packages/kinematics/src/internal/rig-making/modelCords.test.ts#has as many pieces as its stated deviation needs, and never fewer than without one` checks the piece count through the rig. Neither has run on this implementation. A round trip that rejects any excess is unwritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because the curvature and the deviation belong to one cord, contact or stretch. Guides of equal radius repeat one square root, and a lookup by radius would not save work. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo. It has not run on this implementation.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.equivalentCircularRadius

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the radius of the circle with the area of a rectangular section. `equivalentCircularRadius` delegates to `src/internal/cord-mechanics/rectangularEquivalentRadius.ts` and reads only the width and the thickness, in either order.

`modelCords` asks for it before it separates straight from guided lines, so flat lines of any section share it. The loose cord needs the radius for its area and touches others with half the thickness where the flat side is usable. A faulty section gives one finding for each side and refuses only that line.

This follows from source. The flat lines in `packages/kinematics/src/internal/rig-making/modelCords.test.ts` have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `modelCords` calls it once for a line with a flat section and never for a round one.
- Physical response: Reviewed and not applicable. The value is a dimension of the section and starts no simulation.
- Coupling: Reviewed and not applicable. One section is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The formula is direct.
- Approximation: Reviewed and applied. The area is preserved within a few roundings. Taking both roots first keeps the area in range for any representable sides.
- Total cost: Reviewed and applied. A call takes two square roots, one product and one quotient. A single root of the product would save one root but needs a check of its range and a second formula. The root of pi is a constant of the module.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#computes area-equivalent circular radius and rectangular in-plane bending rigidity with unit scaling` recovers the area and has not run on this revision. No case exchanges the sides.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because the radius is read once for each flat line and then passed on. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo and has not run on this revision.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.bendingFromMoments

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the rigidity about another principal axis of a section of one material. `bendingFromMoments` delegates to `src/internal/cord-mechanics/bendingFromMoments.ts` and multiplies the measured rigidity by the ratio of the second moments. The modulus cancels, so the section can have any shape and the material any stiffness.

`partCords` asks for each limp part with a flat course. Geometry measures the ratios of its sides, and the greatest one gives the rigidity within the flat side of the loose cord. Where the result cannot be represented, the part stays a round cord with a finding.

This follows from source. `packages/kinematics/src/internal/rig-making/partCords.test.ts#locates excessive in-plane stiffness and retains the strip as a round cord` covers the refusal through the rig and has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `partCords` calls it once for a flat course and never for a round one. An invalid input makes no product.
- Physical response: Reviewed and not applicable. The value is a property of the section and starts no simulation.
- Coupling: Reviewed and not applicable. One section is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The formula is direct.
- Approximation: Reviewed and not applicable. One product evaluates the law. A positive rigidity that rounds to zero and one beyond the range are refused.
- Total cost: Reviewed and applied. One multiplication is evaluated and a representable result allocates only itself. Integrating the section again for its modulus would repeat what Geometry has measured.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#transfers rigidity between axes using a measured ratio of moments` covers scaling, the return transfer and the limits and has not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because one multiplication costs less than a stored entry. The ratio is read from the course that Geometry prepared for the part and is not measured again. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo and has not run on this revision.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.inPlaneBendingRigidity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the rigidity of a rectangular section within its flat side, `B (w / t)²`. `inPlaneBendingRigidity` delegates to `src/internal/cord-mechanics/rectangularInPlaneBending.ts` and reads the rigidity over the flat side, the width and the thickness.

`modelCords` asks for it in `flatOf` for straight lines and in `flatOfPolyline` for guided ones, each with its own section and stiffness. The loose cord needs it to resist a bend within the flat side. Where it cannot be represented, the line stays a round cord with a finding at its section.

This follows from source. Results through `modelCords` have not been observed on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `modelCords` calls it once for a flat line, and only after its flat side has proved usable. A limp section returns zero without a quotient.
- Physical response: Reviewed and not applicable. The value is a property of the section and starts no simulation.
- Coupling: Reviewed and not applicable. One section is read.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. No motion is read.
- Contact and convergence: Reviewed and not applicable. The formula is direct.
- Approximation: Reviewed and applied. The ratio of the second moments of a rectangle is exact. Where the ratio of the sides overflows, the root of the rigidity is scaled first. Where it rounds to zero, the result is below the range for every finite rigidity and is refused.
- Total cost: Reviewed and applied. The normal range takes one division and two multiplications and allocates only the result. Forming both second moments would take more products and could leave the range earlier.

This follows from source. `src/services/AutoMoviePhysicsCordMechanics.test.ts#computes area-equivalent circular radius and rectangular in-plane bending rigidity with unit scaling` compares the second moments and the scaling, and `src/services/AutoMoviePhysicsCordMechanics.test.ts#keeps directions, slack and material scales when intermediate values lose range` covers extreme ratios. Neither has run on this revision. No case exchanges the sides.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because the rigidity is read once for each flat line and applies to all its pieces. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call. Playback never calls it.

`src/services/AutoMoviePhysicsCordMechanics.test.ts#restores span, division, density and each material result after edits` covers an edit and its undo and has not run on this revision.

- satisfied: true

# src/services/AutoMoviePhysicsCordMechanics.ts#AutoMoviePhysicsCordMechanics.settleSpan

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is the rest of a cord between two holds under its own weight and loads at stated places. `settleSpan` delegates to `src/internal/cord-mechanics/settleCordSpan.ts`, which checks the measurements and reads the pull from `src/internal/cord-mechanics/solveSpanPull.ts`. Physics owns it because the weights decide the shape. It makes no ground and no way. Geometry makes ground of the points in `AutoMovieGeometryEnvironment.prepareLoadedDeck`, and Kinematics lays the way.

The inputs name holds, pieces, matter and weights, and nothing in the source reads what the cord is for. The same call serves a deck under a walker, a clothes line and a rope that is stretched between two posts. A load without a known mass, a cord without slack and one that hangs folded get no state. A load that moves gets the state in which it stands and one `undecided` error, so no caller can take it for a proof of the motion.

The demand is the height of a way over a hanging deck, which takes its shape from what moves over it. `packages/kinematics/src/internal/way-playing/heightsOfWay.ts` states the cord, its carried parts and the mass of the mover, and `packages/kinematics/src/internal/path-laying/layWay.ts` hands them to `packages/kinematics/src/internal/path-laying/settleDeck.ts`. That one calls `settleSpan` once for each asked place of the mover. It reads the place of the mover, `strays` and the findings, makes ground of the places with Geometry, and the way takes its heights from that ground. `packages/compiler/src/internal/staging-compilation/registerPasses.ts` registers `AutoMovieKinematicsPathLaying.lay` as the pass for this, and `AutoMovieKinematicsWayLaying.lay` reaches it from `packages/kinematics/src/internal/staging-playing/playLeg.ts`.

The caller keeps the limits of the result. It passes an unknown mass as `null` and takes no height then. It states a speed of 0, because the pace is chosen after the way is laid, and tells one `undecided` finding of its own for the motion beside every way over a deck. It asks for no cord with guides, with matter that yields, or with a bend and a curved rest, for which the law or its bound does not hold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An invalid input returns after its checks and solves nothing. A folded cord is found in one pass over the pieces, before any step. The places are read once after the solve. `settleDeck.ts` reads only the place of its own load and `strays`. The places of the points come from the same pass over the pieces that `strays` needs, so leaving them out would save their vectors and no pull.
- Physical response: Reviewed and applied. The shape at rest follows from the balance of forces with two unknowns, the pull at the first hold across and up. No simulation starts. The operation does not answer for the response to a moving load and says so.
- Coupling: Reviewed and applied. All loads on one cord are solved together because each changes the pull of every piece. Two cords share nothing here. Cords that are joined to each other lie outside the contract.
- Collision pruning: Reviewed and not applicable. No pair of shapes is tested.
- Continuous clearance: Reviewed and not applicable. The cord is at rest.
- Contact and convergence: Reviewed and applied. The function whose gradient is the miss at the second hold is convex, and each Newton step is cut until it falls, except where rounding hides the fall. A miss of at most 1e-10 of the length ends the search. That is a tenth of the slack below which a cord counts as taut, so it moves the tautest admitted cord by less than 0.0003% of its length. A search that ends before keeps its state with an `undecided` error that gives the miss in metres.
- Approximation: Reviewed and applied. The rule of the lever and half of each weight at both ends are exact for straight pieces that turn freely at their ends. The resistance to bending is left out and bounded. The stiff cord has at most the energy `E` of the bends of the limp one to spare, and every change of a piece costs at least its square times `T / (2 r)`. The inequality of Cauchy from both holds gives `√(C E / 2)` with `C = Σ r / T`. `E` is the bending energy of `src/internal/loose-simulation/writeBends.ts` with the stiffness of `bendCords.ts`. The bound is published as `strays` and holds for a cord that is straight at rest and turns freely in its holds.
- Total cost: Reviewed and applied. Each round reads `n` pieces once for each trial and solves two equations. A general solve would carry two unknowns for each inner point. Steps of time, the present way to this state, move every point in each of many steps. `settleDeck.ts` asks once for each inner point of the cord and once for the middle of each bay that it checks. Every such middle either closes its bay or becomes a place, and no bay is divided any more above 1024 places. So the solves of one deck are at most about twice its final places. No count of rounds has been measured.

This follows from the derivation in the source. `src/internal/cord-mechanics/settleCordSpan.test.ts#lies on the force polygon of its loads in any frame`, `src/internal/cord-mechanics/settleCordSpan.test.ts#stretches, also between holds that are farther apart than its own length` and `src/internal/cord-mechanics/settleCordSpan.test.ts#hangs nearly taut and nearly folded` take their places from a force polygon that needs no solve. `src/internal/cord-mechanics/settleCordSpan.test.ts#bounds how far a resistance to bending moves it, and scales by its units` finds the least energy of a symmetric cord by a search over one angle and compares the stiff one with the bound. `src/internal/cord-mechanics/settleCordSpan.test.ts#shares a load within a piece between both of its ends` checks the lever rule and the ground that Geometry makes of the points. `src/internal/cord-mechanics/settleCordSpan.test.ts#draws both sides straight to the holds wherever a heavy load stands` moves a load along the cord as `settleDeck.ts` does and takes its places from triangles. `src/internal/cord-mechanics/settleCordSpan.test.ts#gives the standing state of a moving load beside an open finding`, `src/internal/cord-mechanics/settleCordSpan.test.ts#has no state without a mass, a slack or a pull` and `src/internal/cord-mechanics/settleCordSpan.test.ts#reports every invalid measurement in input order` state the findings. None of them has run. A count of trials at `n` and `2 n` pieces, a search that does not settle and a comparison with the loose solver are unwritten.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because the state depends on every load, and a load at another place changes the pull of all pieces. `settleDeck.ts` repeats the call for one cord with its mover at other places. What stays between two of them is the check of the measurements, the sum of the lengths, the bare weights and the places of the carried parts. That is one pass of additions and comparisons over the pieces and one search for each part, while every round of the solve takes a root and several quotients for each piece. A prepared cord would therefore save a small part of each call. A start from the pull at a neighbouring place was reviewed and rejected, because the last digits of a rest would then depend on the places asked before it. The pull is computed once, and the points, the places of the loads and the bound are read from it. The function reads only its arguments and keeps nothing, so an edit or its undo equals a fresh call.

`src/internal/cord-mechanics/settleCordSpan.test.ts#sinks under a load where it stands and restores its places after an edit` compares the bare cord before and after a load. It has not run.

- satisfied: true
