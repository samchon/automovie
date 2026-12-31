# src/services/AutoMoviePhysicsPressing.ts#AutoMoviePhysicsPressing.press

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The result is how deep a load presses each of two materials and how much of that stays. Physics owns the response of matter to a load. `press` calls [pressMaterials](../../src/internal/loose-simulation/pressMaterials.ts), which reads the materials, the force and the area. Measured rows, a compliance and unknown matter are properties of the input, so no material is named in the source. A load or an area out of range, a pressure beyond the rows and a missing material are told.

[sinkContacts](../../../kinematics/src/internal/contact-resting/sinkContacts.ts) in Kinematics is the consumer. It gives any contact with a patch its load from the weight that it bears or from a stated force, uses both depths as the overlap and tells each finding.

This is read from the source. The checks of the caller have not run on it, and no independent review exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Without a load no row is read. The caller reads the depths alone. The two shares that stay cost one product each, no more than a request that could skip them.
- Physical response: Reviewed and applied. Measured rows and a compliance give the depth directly and start no simulation.
- Coupling: Reviewed and applied. Both sides carry the same load, and neither depth changes the other one.
- Collision pruning: Reviewed and inapplicable. The contact is given.
- Continuous clearance: Reviewed and inapplicable. This is one load.
- Contact and convergence: Reviewed and inapplicable. Nothing is iterated.
- Approximation: Reviewed and applied. The depth is linear between two rows and goes on as steeply beyond the last one, up to the greatest depth, which is told. [comparePressure](../../src/internal/loose-simulation/comparePressure.ts) orders two loads per area without rounding a quotient, and [readLayerDepth](../../src/internal/loose-simulation/readLayerDepth.ts) rounds the depth once from exact integers. An infinite force or pressure is told, and no load is taken.
- Total cost: Reviewed and applied. R rows cost a binary search of at most the logarithm of R plus 1 comparisons, one comparison with the row below, one with the last row and one exact quotient of eight numbers. A control that scans the rows reads up to R of them and exceeds this from 16 rows on.

`src/services/AutoMoviePhysicsPressing.test.ts#skips unloaded rows and locates the deeper end of a plateau by bisection` is written to count zero reads without a load and at most the logarithm of R plus 4 at 64 and 128 rows. `#the depth follows the pressure and not the load, and its stated share stays`, `#a load beyond the measured rows goes on as steeply, ends at the greatest depth and is told` and `#refuses negative or non-finite load and rescales depths and stays by force and length units` detect a confusion of load and pressure, a missing stop and a hidden unit. None has run on this source.

`#tells a pressure just below a plateau from the plateau, where quotients or products round alike` detects a comparison of rounded numbers, which would give the far end of the plateau. `#reads the rows by the pressure where a load times an area leaves the numbers` does so for products that overflow or vanish. `#matter whose last rows bear one force gives way to its greatest depth at that force` holds a flat last segment on both sides of its force. Their depths follow from the rows by hand. All three passed in the focused run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One contact asks once for each side, so the rows are searched directly and no table is prepared. [returnOfLayers](../../src/internal/loose-simulation/returnOfLayers.ts) asks the same `readLayerDepth`, so both agree on a depth. Nothing is kept, and the answer depends on the inputs alone, so edited and restored rows give what a fresh call gives.

`src/services/AutoMoviePhysicsPressing.test.ts#restores depths, retained compression and findings after row and load edits` compares edited and restored rows and loads with fresh inputs and has not run on this source.

- satisfied: true
