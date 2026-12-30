# src/services/AutoMoviePhysicsPressing.ts#AutoMoviePhysicsPressing.press

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare a zero load, an exact pressure knot and an intermediate load against independent layer depths. Include ordered material-pair effects and pressure-row reads.

Requested result: loaded contact indentation depths (`depths`) and permanent residual depths (`stays`) for two materials under normal load `force` over `area`, together with range/missing findings in `IAutoMovieStagingResult<IPressed, IPressed>`, owned by Physics (`AutoMoviePhysicsPressing.press` delegating to `src/internal/loose-simulation/pressMaterials.ts`).

Every output traces directly to `materials`, `force`, and `area` via measured pressure-depth rows or linear compliance capped by `maximumCompression`, without solving continuum soil/foam mechanics, introducing subject-specific branches, running static geometry queries, or scheduling kinematics. Verified by source review (`pressMaterials.ts`, `returnOfLayers.ts`, and `src/internal/loose-simulation/readLayerDepth.ts`, separated for TS12028) and passing full `src/services/AutoMoviePhysicsPressing.test.ts` (`8/8` passed).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied (`pressMaterials.ts`, `src/internal/loose-simulation/readLayerDepth.ts`): early-returns `{ depths: [0, 0], stays: [0, 0] }` when `load === 0` (`65` to `0` unloaded row reads) and evaluates single-layer `pressed.rows` directly via O(log R) upper-bound binary search (`readLayerDepth`, handling pressure plateaus cleanly) without invoking `prepareLayers` or allocating lookup tables.
- Physical response: Reviewed and applied. Computes contact compliance and plastic permanent set directly from closed-form pressure-depth tables or compliance bounds with zero simulation starts.
- Coupling: Reviewed and applied. Evaluates both sides independently under their common normal load `force` and contact pressure `force / area` without iterative solver coupling.
- Collision pruning: Reviewed and inapplicable. Evaluates one known contact load and area with no collision pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. Static single-load indentation lookup with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Closed-form piecewise-linear lookup and compliance clamp with zero solver rounds; reports negative/overflowing load, non-positive area under positive load, pressure exceeding measured rows, and missing materials under positive load via findings.
- Approximation: Reviewed and applied. Uses piecewise-linear interpolation across measured `(force / area, depth)` rows with linear last-segment extrapolation up to `greatest` (emitting a `"range"` finding whenever `pressure > most`) and linear compliance `Math.min(compliance * load, maximumCompression)` otherwise; unit scaling across `sF` and `sL` is verified in `AutoMoviePhysicsPressing.test.ts`.
- Total cost: Reviewed and applied (`pressMaterials.ts`, `readLayerDepth.ts`): O(1) with zero row reads and no table allocations when `load === 0`, and O(log R) direct binary search over `pressed.rows` with zero `Float64Array` table allocations when `load > 0`, beating the former `O(R log R)` `prepareLayers` setup; verified by full `AutoMoviePhysicsPressing.test.ts` (`8/8` passed).

The previous lookup divided the two loads separately. Equal rounded pressures can select opposite ends of a plateau, and forming the terminal slope or multiplying two unscaled differences can overflow before the bounded depth is known. The zero-load branch still returns a result object.

`comparePressure.ts` orders the original force and area products. Monotone rounding decides distinct products, and Geometry decides a tie from the original factors. `readLayerDepth.ts` uses one common dyadic grid for the selected segment only. Given depth endpoints a and b and force endpoints l and h, the increment is (b − a)(load × face − l × area) / ((h − l) × area). The final plateau continues to the hard stop. Compare neighboring quotients, including a rounded tie, an overflowing intermediate product and a final plateau, against a rational oracle. These controls and current row counts remain unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `press` is a one-shot lookup on one contact load and area, and `readLayerDepth` queries `pressed.rows` directly without allocating multi-query `prepareLayers` tables.

No global caches exist, and `AutoMoviePhysicsPressing.test.ts` (`8/8` passed post-TS12028 split) verifies `restores depths, retained compression and findings after row and load edits` against fresh `structuredClone(request)` and initial state.

`returnOfLayers` keeps the limiting load and area together and calls the same lookup. It scales depth weights by the running maximum and accumulates the returned share directly. No projection, slope or pressure table survives a request.

- satisfied: false
