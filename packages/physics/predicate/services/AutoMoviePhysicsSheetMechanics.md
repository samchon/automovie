# src/services/AutoMoviePhysicsSheetMechanics.ts#AutoMoviePhysicsSheetMechanics.cellLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics returns a material triangle diameter for a sheet with declared motion bounds, or an estimated grid spacing at rest when those bounds are absent. Both are in metres. `src/internal/sheet-mechanics/sheetCellLength.ts` uses the caller's panel areas, masses, gravity and bending stiffness for the cap from `src/internal/cloth-properties/cantileverBendingLength.ts`. The declared branch uses the measured breadth if available. The rest branch also uses the width and placement of the hold and the projected load. Without a hold it assumes no width.

`packages/kinematics/src/internal/rig-making/modelSheets.ts` sizes the cells of every limp part with the result. It passes the hold that `sheetHold.ts` beside it measures at rest, and leaves it out where that measure is null. The operation returns one `range` error for each load, panel, gravity or measure of the hold out of range. `modelSheets.ts` reports each finding under `yields` and the name of the part. A refused part stays rigid, and the other sheets are still laid out.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One pass sums the panel areas. An invalid sheet and one without stiffness take no root. The input list for findings is built only on refusal. A complete placement is measured only if the area term can increase the cell and the bending cap has not already decided it. `loadAngle` reads no outline for unknown tension, a full hold with no point load, or a cell already at the bending cap.
- Physical response: Reviewed and applied. All widths have closed forms and no simulation starts.
- Coupling: Reviewed and not applicable. One sheet has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. Sizing neither excludes a contact nor queries motion. The declared traction and nodal error must cover contacts throughout the motion.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and applied. A declaration of motion bounds requests a maximum material triangle diameter for the displacement limit. Failure to establish it returns an error without a spacing fallback. With no declaration the operation estimates grid spacing from a strip constrained to bend across its rows. The two-dimensional solver also allows twist. For tension `T` the characteristic length is `λ = √(B / T)`. The strip calculation gives the targets `h² = 0.02 E λ` and `h = E / 68`. The latter applies when tension is unknown. Half the bending length caps the result in either case. The estimated extent starts at the greater of the breadth and the square root of the largest panel area. A sphere of the total area gives another lower bound on diameter only under a convexity assumption. With complete forms `AutoMovieGeometrySheetMeshOperations.sheetSpan` limits this contribution to a measured lower bound on diameter, even for folds.
- Total cost: Reviewed and applied. For P panels and V corners, `sheetCellLength` reads P areas on success and refusal. The previous refusal read 2P and allocated P panel tuples. Only invalid panels need tuples now, in declaration order. At most one placement check, one span measurement and one angle pass run. Each corner in the angle pass needs two incident differences and one Geometry angle. With three or fewer panels the total area cannot exceed π times the largest. Estimation starts at E/68 before the bending cap, which can require finer spacing. A declared diameter can also require more downstream triangles to constrain the diagonals.

With `IAutoMovieModelYieldSheet.accuracy` supplied, `src/internal/sheet-mechanics/boundedSheetCell.ts` uses the bounds for the final scaled sheet throughout the motion. Each triangle must lie in one material panel. Its rest diameter `h` includes every diagonal. For barycentric weights `wᵢ`, the weighted mean square distance to the vertices equals `Σᵢ<ⱼ wᵢ wⱼ |xᵢ-xⱼ|² ≤ h²/3`. With stretch at most `L = 1 + compliance × traction` in every direction, the distance to the affine interpolant is at most `L h / √3` by the weighted root mean square. A bound `K` on the variation of deformed tangents gives an independent bound of `K h²/6`. The first-order terms cancel at the barycentric point. Each remainder is at most half the variation bound times squared distance. This includes interior displacement in two material dimensions.

The reference `E` for this branch is the smaller of measured breadth when present and the square root of the largest panel area. The remaining allowance `D = E/200 - nodalError` accounts once for all other error, including vertex motion, solving, attachment and rounding. Either interpolation bound suffices. For positive room choose the larger squared diameter of `3 D² / L²` and `6 D / K` when available. Zero variation permits the bending cap even at exact exhaustion. An exhausted budget without such a bound or the absence of a positive representable diameter gives an `undecided` finding. Invalid inputs retain field order. Omission preserves the rest estimate.

One eight-value `finiteBinary64Grid` holds the inputs for both comparisons. The earlier subtraction after rounding the area root refused a feasible diameter for area `1 + 2^-52` m² and nodal error 0.005 m. The rounded root equals 1 m for both that area and 1 m². In grid units compare area `A` with `B²`, where `B` is 200 times the nodal error. For a nonsquare area, `(A-B²)/(floor(√A)+1+B)` conservatively retains the positive remainder. A deciding breadth, an affine surface or an exhausted allowance needs no area root. A cap that already fits saves the diameter root. Otherwise `integerSqrt` takes the floor at 53 or 54 significant bits, stopping at the subnormal grid. Discarding any extra bit before `roundDyadicQuotient` keeps the diameter within the bound.

The diameter path reads no corner and invokes no span query. If the panel area sets the extent and the nodal cost is zero, the squared stretch allowance uses the area directly. With area 1875/1024 m² and unit stretch the limiting diameter is exactly 3/256 m, since its square is three times the area divided by 40000. Rounding the area root downward before squaring would needlessly reduce the allowance. Without a tangent bound this saves the entire area root. When neither stretch nor tangent variation supplies a finite limit, the request fails before allocating a grid.

The declared peak must cover local transfer through seams, inertia, shear and contact over time. A kilogram 2 m from a pivot crossing the bottom of a turn at 2 rad/s under 8 m/s² needs 16 N of radial force, compared with 8 N at rest. Its rest shape gives neither its speed nor the width across which that force acts. `modelSheets.ts` forwards the declaration for the scaled occurrence.

Without these bounds the constant 1/4 belongs to the equations of the solver for rows of cells, in which `src/internal/loose-simulation/foldFacets.ts` gives the fold at a clamp the stiffness `2 B / h`. For a long sheet that is clamped level the error is `0.154 h² / λ` by derivation. Evaluated on these equations against rows at least 15 times finer, it is up to 0.195 where the tension falls off within the bend, and up to 0.235 at a clamp that leans 30 degrees upward. The error in cells is up to 0.245 and 0.337 there. Those samples describe the row equations at particular depths. They give no bound between depths or for the full solver. A long sheet at a clamp that leans farther upward comes near to buckling, where no such constant exists.

For the one-dimensional strip up to its bending length `c`, an error of its angles turns them by at most `(L / c)³ / 4` of its greatest value again. This contraction for the strip does not establish the behavior of the triangulated sheet.

For one level line on a convex panel, `packages/kinematics/src/internal/rig-making/sheetHold.ts` clips the interval to the outline and measures the perpendicular extent. `modelSheets.ts` passes its start and depth in metres. With breadth `S`, area `A` and transverse extent `D`, each section has length at most `min(D, 2 A / S)`. Its length profile is concave and lies above the triangle from its peak to the two ends. In `sheetCellLength.ts`, `depthFactor` multiplies the mean distributed weight per metre by at most `min(DS/A, 2)`. The carried mass keeps its own point term. Without depth, the strip estimate uses the mean alone.

Let `s` be the width divided by breadth and `u` the smaller uncovered distance at either end divided by breadth. At least `s(s+2u)` of the uniform mass projects onto the interval. A convex polygon's section lengths are piecewise linear and concave. They are a nonnegative sum of linear ramps from the endpoints and triangular profiles for each drop in slope. For an interval `[a,b]` on the unit breadth and a triangular peak at `t` inside it, the fraction is `1 - a²/t - (1-b)²/(1-t)`, concave in `t`. For peaks outside, the fraction is smallest at the far endpoint. The two limiting ramps give `b²-a²` and `(1-a)²-(1-b)²`. Their minimum is the stated fraction. This bounds the projected mass alone.

The clamp lies on the line only if no cell is held past it. Geometry's `heldPoints` holds all corners of each triangle that the line touches, so a hem that is held by them has its clamp one row inside the sheet. At a level clamp on the 28 rows of the square above that moves places by about 5% of the side, ten times the limit. It is nothing for a sheet that hangs straight down from its hold. Shorter cells for the whole sheet would be the wrong repair, since a narrow row that is held at the line removes this error.

How far a clamp at the distance `g` past the line moves places, with the angle `a` from the plumb line at which the sheet leaves:

- A sheet that leaves level or downward is off by less than `11 g` at any depth from `100 g`, by derivation. The shorter strip hangs at larger angles everywhere, by at most `2 g sin(a / 2) / λ`, and this difference falls off within `6.2 λ` of the clamp.
- One that leaves up to 30 degrees upward is off by less than `11 g` too, by derivation from the same depth on. There the weight can enlarge a difference of the angles near the clamp, by a factor of at most 1.44, and of at most 1.09 for a depth from `3.5 λ`. So the difference is at most `2.49 g / λ` or `1.88 g / λ`. It adds up to at most its greatest value times the depth, or times `5.5 λ` for a deeper sheet. This holds for the shape whose angle only grows from the free end.
- A sheet no deeper than its bending length is off by less than `g` at every clamp, by the contraction above.
- The earlier statement `2 g sin(a / 2)` was wrong as a bound. It is what remains for a sheet much deeper than `λ`. The shorter strip is also lighter, so a shallower one is off by more, about 4% at the 28 rows.

These numbers are the part of the clamp alone. The whole error of a place is at most that part and the one of the cells together.

Geometry's `layHeldSheet` holds a row of height `g` equal to the square root of the largest form area divided by 2^18 unless coordinate rounding requires more. The strip's `11 g` term alone then takes 0.0042% of the extent. This leaves the mesh error and the effect of the coordinate frame to check separately.

`modelSheets.ts` lays its sheets with `layHeldSheet` and takes the held points from it, so a straight hold is clamped at its line. A point, a patch and a curved line hold whole cells. `sheetHold.ts` gives the bending length from which the bound holds as `derivedFrom`, and `modelSheets.ts` warns where it does not.

A force `P` at one point gives a radial length estimate `λ = α B / P`. The angle `α` is the least supplied panel corner up to a right angle. `loadAngle` uses `AutoMovieGeometryVector3.angleBetween` on the incident directions of each ordered outline. Panels described by area alone assume a right angle. The following loads can control the estimate.

- All that is carried counts as one such force.
- The estimate puts the mass outside the projected interval and all carried mass at one end. An unknown start gives the end-interval bound `(b / S)²` for the fraction inside.
- A hold at a point bears the whole weight as one. Its bend is no wider than the one across `S`.
- On a partial level line, a projected mass centre also gives a moment about each end. The equivalent force at the opposite end can exceed the whole weight.

In `packages/kinematics/src/internal/rig-making/sheetHold.ts`, `massCentre` combines the area centroid with the nearest panel locations of stiff weights from `carryingPoints`. The projection `centre` shares the origin and direction of `start`. Unknown locations retain the previous estimate. A centre outside the panel projection or supplied without a positive clipped interval gives a range finding.

In `sheetCellLength.ts`, `endLever` bounds the larger of two equivalent vertical forces in the undeformed pose. Support the spread mass directly over the interval at its own projection. Balance the remaining weight and first moment by forces at the ends. Their sum is nonnegative, so the larger upward force dominates both magnitudes. With total weight `W`, interval width `b` and centre `x` measured from the first end, the larger signed moment before subtracting direct support is `W max(x, b-x)`. Each direct moment is at least the guaranteed spread weight inside times `b/3`, because the centroid of every triangular section profile lies in the middle third. For peak-to-mean depth bound `k`, the complementary moment weight is one outside the interval and averages half inside. The direct moment divided by spread weight and width is therefore also at least `1-k(1-s/2)`. Use the stronger lower bound. The residual moment cannot exceed the residual weight bound times the farthest panel distance from either end. Divide by `b` for force. A rectangular panel fills its box and the direct subtraction is exact. Independent couples, deformation and other contacts can alter the actual force distribution.

The lever adds constant work. Where the intermediate point length or ratio loses range, `radialLength` combines both distances and the mass scale in the dyadic quotient. A force of 1 N acting 0.75 m from the first end of a 0.25 m grip requires 3 N at the other end and −2 N at the first. Changing the measured load location changes both equivalent reactions.

The original point law assumed a right angle even at a 45 degree corner. The material there occupies half the assumed sector and the predicted bend length was twice too large. The projected area fraction bounds the weight outside the hold on one convex panel. It does not bound the local reaction including a support moment. These widths are estimates, and the constants 1/4 and 0.34 are taken over from the straight bend. No derivation bounds the error of the triangles around a point.

For finite mass M and area A, the density M/A can lose its range while the cube B A/(M g) remains ordinary. For example, M and B equal to the smallest positive binary64 value, A = 4 and g = 4 give a bending length of 1 m. The quotient M/A rounds to zero. The shared material law combines significands and exponents before rounding the scaled cube on this path. An overflowing sum of two finite masses needs one binary shift and an overflowing area sum needs at most 32, since the panel array has fewer than 2³² entries. The powers enter the cube with opposite signs. The strip, radial and span calculations restore their respective scales separately. If the bending length itself overflows, half of the largest finite length still satisfies the cap. This matters on an affine surface, where the interpolation error places no other limit on the diameter. If halving a length rounds a subnormal result upward, subtract one subnormal step to keep the cap at or below half. For a length of three such steps the cap is one step.

Sixteen folded square metres of material can fit within a box of diagonal 1.44 m. The spherical estimate alone gives 2.257 m. `packages/geometry/src/internal/sheet-mesh/sheetSpan.ts` measures placed corners from one anchor and deducts its rounding allowance. This limits the contribution of the spherical estimate and can depend on which corner is first.

For estimates, `modelSheets.ts` can merge matching parallel strips through `uniformStrips.ts`. A declared bound keeps the original panels so that a triangle cannot cross a tangent break and merging areas cannot raise the allowance. `joinHem` combines adjoining axis-aligned segments on one link. Across a supporting seam of length s, a panel weighing 1 N requires mean vertical reaction 1/s N/m, or 100 N/m at 1 cm versus 1 N/m at 1 m. Equal areas allow either seam, and a known mean still cannot bound the peak.

- Around a point load the plate curvature grows as `P / (4 π B) ln(R / r)`. Spreading that load over a triangle introduces a logarithmic dependence on its diameter. The strip constants alone do not bound this error.
- At a point hold no length of cells gives the limit. A plate turns freely about a point, but the triangle that is held there keeps its slope. The moment for the angle `θ` over a held spot of the radius `r` is `4 π B θ / ln(R / r)`, so it fades only with the logarithm of the cells. Finer cells were rejected for this reason. The case needs a hold with an area, or one that keeps a place and no slope.

In `packages/geometry/src/internal/sheet-mesh/layHeldSheet.ts`, diameter mode reserves room for a held row, accounts for grid diagonals and calls `measureSheetDiameter.ts` after the last change. The measurement examines three edges per triangle and compares squared distances on an exact grid when rounding straddles the threshold. In `packages/kinematics/src/internal/rig-making/modelSheets.ts`, a missing or excessive measured diameter gives an undecided error alongside the mesh. A capacity refusal keeps the part rigid. Omission skips the diameter measurement.

`sheetCellLength` now accompanies each positive estimate with one `undecided` warning carrying its spacing in metres. This costs one finding with no additional measurements or mesh work. `modelSheets.ts` passes the result through `rigProperty` in `packages/kinematics/src/internal/rig-making/rigProperty.ts`, which prefixes the yield and part to its segments before returning the spacing. Hold and point-load warnings still describe their separate causes. No estimated spacing certifies the diameter or the motion.

The rest estimate belongs to one pose of the hold. Its assumptions are as follows.

- A turn about the plumb line changes nothing. Neither does a turn of a level hold about its own line, as long as the sheet leaves it at most 30 degrees upward or is no deeper than its bending length.
- A turn that slants the line can gather the whole weight at its upper end. A slanted line and a point can supply the same zero width and breadth. The line constrains rotations that the point permits. Their common estimate cannot establish the response of either support.
- A steady acceleration enters through the size of the pull that is left of gravity.
- A deeper sheet that leaves its hold more steeply upward has no bound. It can fall to either side.
- At the bottom of a circular swing a concentrated mass pulls with `m(g + v²/R)`. Static gravity and mass say nothing about the speed or radius. Motion and reactions are unavailable during rig sizing.

Without declared accuracy, `modelSheets.ts` sizes a sheet once at rest, with width zero from `sheetHold.ts` for a slanted line. For a prescribed circular orbit with speed at most `V` and radius at least `r > 0`, the inward reaction needed against gravity alone is at most `m(g + V²/r)`. This bounds the radial component for that orbit. A flexible sheet can have relative motion and impacts. Neither the orbit nor its speed is specified at rig construction. `holdMeshes.ts` and `sweepMeshes.ts` obtain loads at individual steps on the existing mesh. These loads do not bound displacement over an interval or force on a different mesh.

For a partial grip of width b carrying W with no independent couple, a signed traction bounded by p achieves the greatest moment with −p on the first (b−W/p)/2 and +p on the rest. Integration gives (p b² − W²/p)/4. An offset d therefore requires a peak at least 2|d|/b + √(1+4d²/b²) times the mean. The spreading strip uses this lower bound before comparison with the point bend. Further concentration can preserve the same moment.

In `src/internal/loose-simulation/foldFacets.ts`, transporting the two slopes to their shared midpoint combines the local twist of each triangle. The two contributions coincide with the single fit on a quadratic and avoid extending one triangle's twist over both neighbours. The original fit remains on ambiguous seams and where the transfer would amplify angular noise.

The guaranteed request uses the interpolation inequality over every panel and time with the declared bounds. A failed inequality never selects the strip estimate. The separate request for an estimate returns its unresolved motion error alongside the spacing even on a full level hold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Before laying a sheet, `modelSheets.ts` reads `bendingLength` from the same result for thickness and departure checks. A representable length requires one area traversal and one cube root for positive stiffness. Recomputing it separately required a second traversal and root. When only the spacing is representable, the length is null and the caller requests the separate material diagnostic. Failure of sizing itself skips that check.

The request retains neither the panels nor their derived properties. Edits and restoration read the current inputs, including the current motion declaration. `measureProperty` receives the computed value on refusal. Invalid panel tuples, scalar findings and interval faults remain in their declared order.

- satisfied: true

# src/services/AutoMoviePhysicsSheetMechanics.ts#AutoMoviePhysicsSheetMechanics.density

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the areal density of a laid sheet, kg/m². `src/internal/sheet-mechanics/sheetDensity.ts` divides bare and distributed mass by the triangulated area, which Geometry measures in `measureSheetArea`. Concentrated loads stay out, since they weigh at their own points. The masses and the surface come from the caller, so any triangulated sheet is served.

`packages/kinematics/src/internal/rig-making/modelSheets.ts` writes the result on the loose sheet, whose points then carry the mass. Density times area returns the distributed mass.

Negative loads and a surface without area give `range` errors together. `modelSheets.ts` asks for the density before the part leaves its link and reports each finding under `yields` and the name of the part. A refused part stays rigid, and the other sheets are still laid out.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. One pass over the triangles, one sum and one quotient give the result. The list of inputs is built only for a refused sheet.
- Physical response: Reviewed and applied. The quotient needs no simulation.
- Coupling: Reviewed and not applicable. One sheet has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The surface is at rest.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and not applied. The area is that of the triangles that the solver uses, so mass is conserved on them.
- Total cost: Reviewed and applied. For T triangles the bound is T cross products, T lengths and one vector for the whole call. `packages/geometry/src/internal/sheet-mesh/measureSheetArea.ts` writes every product into that vector through `AutoMovieGeometryVector3.crossDifferenceInto`. An earlier version allocated three vectors for each triangle and exceeds the bound. Both take the same differences and products in the same order, so the area is the same number.

When two finite distributed masses overflow on addition, `sheetDensity` divides both masses and the area by two before taking the quotient. For equal masses of 2¹⁰²³ kg over 2 m² the density is still 2¹⁰²³ kg/m². A result outside binary64 range, including a positive quotient rounded to zero, goes to `measureProperty` with the original inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller `modelSheets.ts` measures the final triangulation once and stores the resulting density on the loose part. Welding and clamping can change the area from that of the input panels. No state survives a call to `sheetDensity`, so changing, collapsing or restoring a surface also recomputes its findings.

- satisfied: true
