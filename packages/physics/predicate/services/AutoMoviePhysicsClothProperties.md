# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.flexuralRigidity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`flexuralRigidity` forwards density, gravity and bending length to `src/internal/cloth-properties/clothFlexuralRigidity.ts#clothFlexuralRigidity`, evaluating Peirce's cantilever law `B = density * gravity * bendingLength^3`. Nonpositive density or gravity and negative bending length produce range findings; a positive zero or overflow result is refused. Inputs are caller material values and no branch names a subject.

Physics owns the flexural-rigidity law for sheet and cord material declarations; Geometry supplies only public math helpers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs return without evaluating the cubic product; zero bending length returns zero without unnecessary work; one polynomial product chain computes the value.
- Animation separation: Reviewed and applied. The law is closed form; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One material number is produced with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No pairs exist.
- Continuous clearance: Reviewed and inapplicable. Material rigidity is time-independent.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs; the scale boundaries are checked directly.
- Approximation: Reviewed and applied. Rounding bounds are checked at extreme scale by comparing the cube against both rounding boundaries of the greatest finite binary64 value; normal evaluation uses exact IEEE arithmetic with a small error bound.
- Total cost: Reviewed and applied. A fixed number of multiplications and comparisons per call with no allocation; no table or cached input.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No input is retained; the result follows from current values, so edit and undo reproduce fresh results. No global cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.bendingLength

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bendingLength` forwards density, gravity and bending rigidity to `src/internal/cloth-properties/clothBendingLength.ts#clothBendingLength`, evaluating the inverse Peirce law `c = (bending / (density * gravity))^(1/3)`. Invalid inputs and unrepresentable results return findings; a valid zero bending gives zero. Inputs are caller material values and no branch names a subject.

Physics owns cantilever bending length; no geometry query or animation is constructed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Invalid inputs return before the quotient/cube root; a zero rigidity returns zero; one quotient and one cube root compute ordinary values.
- Animation separation: Reviewed and applied. Closed-form evaluation; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One scalar is produced with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No candidate pairs exist.
- Continuous clearance: Reviewed and inapplicable. The value is time-independent.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement; a cube root is the direct inverse formula.
- Approximation: Reviewed and applied. Extreme magnitudes use direct validation against binary64 rounding boundaries; ordinary values use the direct power/root formula and reported range findings for overflow or underflow.
- Total cost: Reviewed and applied. Fixed arithmetic per call, no allocations and no state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reads only arguments and keeps nothing; edit/undo sees fresh values and no cache exists.

- satisfied: true

# src/services/AutoMoviePhysicsClothProperties.ts#AutoMoviePhysicsClothProperties.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's material declaration to `src/internal/cloth-properties/prepareClothProperties.ts#prepareClothProperties`, resolving id, thickness (explicit or density/bulkDensity or water-equivalent fallback), bending (explicit or Peirce law from bendingLength and gravity), warp/weft/shear stiffnesses and optional damping. Missing or out-of-range values yield named findings beside a subject-free fallback sheet; every value comes from the caller and no branch names a subject.

Physics owns the sheet material record and findings; Geometry provides mesh/material consumers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Each field is resolved once; explicit values take precedence; an invalid explicit thickness falls back to bulk/water derivation; an invalid bulk density falls back to water-equivalent thickness; no unnecessary law evaluation occurs when bending is explicit.
- Animation separation: Reviewed and applied. The operation resolves material data only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One material record is built with no coupling group.
- Clearance pruning: Reviewed and inapplicable. No spatial query exists.
- Continuous clearance: Reviewed and inapplicable. No interval is evaluated.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs; bending length inversion is direct.
- Approximation: Reviewed and applied to fallback choices. `resolveThickness` uses `density / bulkDensity` only when finite positive and falls back to `density / 1000` (water-equivalent) with a finding when absent/invalid; `resolveBending` uses zero limp fallback when neither bending nor bendingLength+gravity is usable and reports every missing/range cause. Nonnegative stiffnesses and damping are admitted directly; negatives become null/omitted with findings.
- Total cost: Reviewed and applied. Each requested field is resolved at most once with constant scalar work; no arrays are allocated beyond the findings list and returned sheet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

No material is retained between calls; each call resolves from current arguments, so edit and undo reproduce the same sheet and findings. No preparation or cache exists.

- satisfied: true
