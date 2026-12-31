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

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The product uses no retained inputs. `prepareClothProperties` calls the law at most once, and `measureProperty` receives the computed value on refusal. Editing a measurement or restoring it therefore uses only the current values.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the inverse of Peirce's law, `c = (B / (density * gravity))^(1/3)`, m. `src/internal/cloth-properties/clothBendingLength.ts` admits the measurements and reads `cantileverBendingLength.ts`, the only statement of the law in Physics.

A rigidity of zero gives zero. Invalid measurements give one `range` error each, and a length outside the binary64 range gives another.

For sheets, `src/internal/sheet-mechanics/sheetCellLength.ts` supplies the combined load and panel area. For rods, `src/internal/cord-mechanics/elastogravitationalLength.ts` supplies mass per metre and rigidity of the whole section. `packages/kinematics/src/internal/rig-making/modelCords.ts` and `partCords.ts` use the latter through `AutoMoviePhysicsCordMechanics.pieceLengthForBending`.

Both callers admit their original measurements, so a failed sheet identifies the loads and panels and a failed cord identifies its linear density. The public material operation receives areal density. `packages/kinematics/src/internal/rig-making/modelSheets.ts` reads the length from the sizing result for comparison with twice the thickness and requests the separate material finding only if sizing returned a spacing without a representable length.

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

For a combined mass and area, the internal law retains both inputs until it knows that their quotient and the direct cube have adequate range. Otherwise it combines B times area and mass times gravity by exact binary exponents and integer products. Restoring the aggregate scales before taking the cube root preserves a representable length even when density alone overflows. Unit measure needs no additional decomposition for either material density or cord linear density.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The calculation uses only its scalar arguments and fixed direct-range limits. `clothBendingLength` returns the computed value through `measureProperty` on refusal without repeating the root. An edit and its reversal each evaluate the current material afresh.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the resolution of a fabric into the numbers that the sheet solver reads. `src/internal/cloth-properties/prepareClothProperties.ts` takes thickness as stated, else from bulk density, else as that of water of the same mass. It takes rigidity as stated, else by `flexuralRigidity`, else as zero. The caller's inputs alone select each branch, and no fabric is presumed. Each assumed value has a `missing` warning and each invalid one a `range` error, beside a usable sheet.

When no fabric is specified, `packages/kinematics/src/internal/rig-making/garmentRig.ts` forwards the findings and passes the result to `src/internal/garment-wear/writeGarmentSheet.ts`. Missing warp, weft and shear become null, which fixes both lengths and their included angle. `src/internal/loose-simulation/readFabric.ts` selects the coupled projection of all three constraints in `pullSheet.ts` even with a stated warp. Explicit fabric bypasses this preparation.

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

A positive density whose water thickness rounds to zero gives a range error beside the zero. If the bulk density fails, `resolveThickness` computes the replacement once and uses it in both the diagnostic and the returned material. The previous failure path calculated that same quotient twice. The bulk-density finding precedes any finding about the replacement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`garmentRig.ts` prepares the fabric once and passes the record to the layout and sheet. The operation retains no material, so an edit or undo resolves thickness, bending, stretch and damping from the current values in that order.

- satisfied: true
