# Verify geometric results

Exercise each measurement across its domain.

## Scaling

For a dimensional scaling comparison, supply every dimensional input explicitly, including [contact defaults](../dynamics/contact.md) resolved for the reference case. Rescale length and time in all inputs, including tolerances. Require each result to scale by its own units within rounding error. For a larger deviation, check for an undeclared constant.

Separately omit each optional quantity and vary body and scene size. Check fixed metre defaults against the same physical distance and relative defaults against their stated scales.

## Contact and clearance

Require a collision witness when both endpoints and the midpoint are clear but the pair collides between samples. Require an undecided result when the pose budget runs out without a proof or a witness. For a provable gap near the limit, require a finite lower bound no greater than the independently known minimum. Check clearance proofs at exact ties and on both sides of the limit, including placements whose rounded center distances agree but whose exact gaps require different decisions. For placed spheres, require the reported gap inside the certified interval, its sign and nearest binary64 value against an independent calculation, and matching verdict, minimum clearance, worst breach and witnesses; for containment require the outermost corner to win among equal rounded margins. Compare rotated meshes with local detail smaller than the placement coordinate spacing, spheres on both sides of a closed face within one coordinate spacing, competing cuts in separate open-mesh tree branches, and passage decisions at the slack limit in both operand orders. Require a common translation to preserve relative placement within tolerance.

The full scenario list with boundary values, tie orders and tree-branch cases is recorded in [the design record](../../../../../.wiki/ci-engine/instruction-moves.md) and owned by the physics clearance/contact tests.

## Cloth and soft bodies

- Compare the same instants at different playback rates and seek orders.
- Require invariance under mesh reflection and diagonal flips.

## Resumption

Compare a fresh start with a continuation on a moving anchor. Verify the unchanged asset, held material points, release pose and findings. Require direct seeks to match uninterrupted playback across ownership changes.

For a conflicting initial state, verify the [reported conflict and retained state](../dynamics/simulation.md#resume).
