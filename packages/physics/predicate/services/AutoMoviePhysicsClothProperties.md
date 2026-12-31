# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.flexuralRigidity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns Peirce's flexural rigidity `B = density * gravity * c³` of a fabric, N·m. `src/internal/cloth-properties/clothFlexuralRigidity.ts` reads only those three measurements and serves any fabric. `prepare` calls it when a fabric states a bending length and gravity instead of a rigidity.

A length of zero gives zero, the rigidity of a limp sheet. Invalid measurements give one `range` error each. A positive length whose rigidity overflows or rounds to zero gives a `range` error.

`packages/human/src/executable/capture/underwear/HUMAN_CAPTURE_KNIT.ts` asks for the rigidity of a jersey of 0.2 kg/m² with an estimated bending length of 10 mm under 9.81 m/s². An earlier version wrote the product out by hand there. A refusal stops that module with the findings as the cause. `declareHumanUnderwear.ts` beside it passes the fabric to the archetype whose cloth the capture fits, so the result reaches the garment solver.

`prepare` serves any fabric that states a bending length by the same law, and does not run it for one that states none.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An invalid measurement and a length of zero multiply nothing. Factors within `2^±204` take four multiplications. Only other magnitudes are decomposed.
- Physical response: Reviewed and applied. The material law is a closed form and starts no simulation.
- Coupling: Reviewed and not applicable. One fabric has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The property does not depend on time.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and not applied. The law is exact. Ordinary factors round four times, at most 2 ε. Extreme factors are multiplied exactly and rounded once.
- Total cost: Reviewed and applied. The bound is one evaluation for each request and no decomposition of ordinary factors. An earlier version evaluated a refused fabric twice, and decomposing every input takes three decompositions.

In `src/services/AutoMoviePhysicsClothProperties.test.ts`, `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` requires no decomposition for ordinary factors and three for extreme ones. `preserves rigidity when the weight overflows or loses significant bits` compares extreme products within 1e-12. `distinguishes numerical range loss from a limp sheet` separates a lost value from zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Four multiplications cost less than a key, so nothing is prepared or stored. The file holds constants alone, so equal inputs give equal answers after any edit or undo. `prepare` calls the law at most once for a fabric, and the refused path passes the value already calculated to `measureProperty`. `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` edits and restores the length. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the inverse of Peirce's law, `c = (B / (density * gravity))^(1/3)`, m. `src/internal/cloth-properties/clothBendingLength.ts` admits the measurements and reads `cantileverBendingLength.ts`, the only statement of the law in Physics.

A rigidity of zero gives zero. Invalid measurements give one `range` error each, and a length outside the binary64 range gives another.

The law serves unrelated matter with different inputs. `AutoMoviePhysicsSheetMechanics.cellLength` reads it with the mass of each square metre and the rigidity of a sheet, and `packages/kinematics/src/internal/rig-making/modelSheets.ts` sizes cells by it. `src/internal/cord-mechanics/elastogravitationalLength.ts` reads it with the mass of each metre and the rigidity of a whole section, and `modelCords.ts` and `partCords.ts` beside `modelSheets.ts` divide cords by it through `AutoMoviePhysicsCordMechanics.pieceLengthForBending`.

Both paths read the internal law and admit their own measurements, since a sheet must name its loads and panels and a cord its mass for each metre. The public form admits a fabric by its areal density. `modelSheets.ts` asks it whether a part is thin enough to bend as a sheet, by half of the length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. An invalid measurement and a rigidity of zero take no root. Factors within `2^±340` take one product, one quotient and one power. Only other magnitudes are decomposed.
- Physical response: Reviewed and applied. The material law is a closed form and starts no simulation.
- Coupling: Reviewed and not applicable. One fabric has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The property does not depend on time.
- Contact and convergence: Reviewed and not applicable. No solver runs. At the largest scale the cube is compared exactly with both rounding boundaries of the greatest finite number.
- Approximation: Reviewed and applied to the exponent. The binary64 value of 1/3 differs from a third by less than 2e-17, which the logarithm of the cube scales. Within `2^±1023` that is a relative error below 2e-14.
- Total cost: Reviewed and applied. The bound is one power for each request, or two beyond the direct range. An earlier version evaluated a refused fabric twice.

In `src/services/AutoMoviePhysicsClothProperties.test.ts`, `recovers length when weight or the cube loses range or significant bits` compares extreme lengths within 1e-12. `satisfies Peirce's law and its inverse across areal densities and gravities` inverts ordinary fabrics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One power costs less than a key, so nothing is prepared or stored. The files hold constants alone, so equal inputs give equal answers after any edit or undo. The refused path passes the value already calculated to `measureProperty`. `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` edits and restores the rigidity. The edit and restore case passed locally.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the resolution of a fabric into the numbers that the sheet solver reads. `src/internal/cloth-properties/prepareClothProperties.ts` takes thickness as stated, else from bulk density, else as that of water of the same mass. It takes rigidity as stated, else by `flexuralRigidity`, else as zero. The caller's inputs alone select each branch, and no fabric is presumed. Each assumed value has a `missing` warning and each invalid one a `range` error, beside a usable sheet.

Where no fabric is specified, `packages/kinematics/src/internal/rig-making/garmentRig.ts` forwards the findings and passes the result to `src/internal/garment-wear/writeGarmentSheet.ts`. Missing warp, weft and shear become null, which fixes both lengths and their included angle. `src/internal/loose-simulation/readFabric.ts` selects the coupled projection of all three constraints in `pullSheet.ts` even with a stated warp. The cut-panel free-fall case in `src/services/AutoMoviePhysicsSheetMechanics.test.ts` reproduced a 6.026 mm residual with separate projections. Both the coupled and the elastic control passed the 5 mm limit over five intervals of 25 ms. An explicitly supplied fabric skips preparation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A valid stated thickness skips the bulk density, and a stated rigidity skips the bending length and gravity.
- Physical response: Reviewed and applied. All properties are closed forms and no simulation starts.
- Coupling: Reviewed and not applicable. One fabric has no second body.
- Collision pruning: Reviewed and not applicable. No pair exists.
- Continuous clearance: Reviewed and not applicable. The properties do not depend on time.
- Contact and convergence: Reviewed and not applicable. No solver runs.
- Approximation: Reviewed and not applied. No value is interpolated or fitted. The thickness of water and a rigidity of zero stand for unstated values and are named as assumptions in warnings, not as estimates of the fabric.
- Total cost: Reviewed and applied. The bound is at most two quotients for the thickness, one evaluation of the rigidity law and one record. Deriving every property regardless of what is stated exceeds it for a fabric that states its thickness and rigidity.

A positive density so small that its water thickness rounds to zero gives a `range` error beside the zero. A bulk density whose thickness leaves the range gives a `range` error that says so. In `src/services/AutoMoviePhysicsClothProperties.test.ts`, `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` counts zero reads of skipped inputs and positive reads of needed ones. `reports unrepresentable thickness and bending before publishing the fallback` covers extreme bulk densities and the tiny density.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`garmentRig.ts` prepares the fabric once and passes the record to the layout and the sheet. The operation keeps nothing, so an edit or undo is resolved afresh with its findings in the same order. `restores rigidity, bending length and prepared sheets after edits and skips unused derivations` makes the density invalid, restores it and compares the sheets and findings with clones. The edit and restore case passed locally.

- satisfied: true
