# Verify physical laws

Exercise each regime the law covers.

## Scaling

For a dimensional scaling comparison, supply every dimensional input explicitly, including [contact defaults](../dynamics/contact.md) resolved for the reference case. Rescale length, mass and time in all inputs, including tolerances. Require each result to scale by its own units within rounding error. For a larger deviation, check for an undeclared constant.

Separately omit each optional quantity and vary body and scene size. Check fixed metre defaults against the same physical distance and relative defaults against their stated scales.

## Contact and clearance

Require a collision witness when both endpoints and the midpoint are clear but the pair collides between samples. Require an undecided result when the pose budget runs out without a proof or a witness. For a provable gap near the limit, require a finite lower bound no greater than the independently known minimum. Check clearance proofs at exact ties and on both sides of the limit, including placements whose rounded center distances agree but whose exact gaps require different decisions. For placed spheres, require the reported gap inside the certified interval, its sign and nearest binary64 value against an independent calculation, and matching verdict, minimum clearance, worst breach and witnesses; for containment require the outermost corner to win among equal rounded margins. Compare rotated meshes with local detail smaller than the placement coordinate spacing, spheres on both sides of a closed face within one coordinate spacing, competing cuts in separate open-mesh tree branches, and passage decisions at the slack limit in both operand orders. Require common translation to dissipate no frictional energy.

The full scenario list with boundary values, tie orders and tree-branch cases is recorded in [the design record](../../../../../.wiki/ci-engine/instruction-moves.md) and owned by the physics clearance/contact tests.

## Cloth and soft bodies

- Increase the step count and require no visible change.
- Require invariance under mesh reflection and diagonal flips.

## Resumption

Compare fresh starts with settling omitted, disabled and requested. Check the initial shape and the unchanged asset. Include a simulated part on a carried body and a part that only follows it. Check the states, intervals and findings returned for each.

Require resumed and uninterrupted runs over the same interval to agree, including across ownership changes.

For a conflicting initial state, verify the [reported conflict and retained state](../dynamics/simulation.md#resume).
