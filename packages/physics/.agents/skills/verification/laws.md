# Verify physical laws

Exercise each regime the law covers.

## Scaling

For a dimensional scaling comparison, supply every dimensional input explicitly, including [contact defaults](../dynamics/contact.md) resolved for the reference case. Rescale length, mass and time in all inputs, including tolerances. Require each result to scale by its own units within rounding error. For a larger deviation, check for an undeclared constant.

Separately omit each optional quantity and vary body and scene size. Check fixed metre defaults against the same physical distance and relative defaults against their stated scales.

## Contact and clearance

- Require a collision witness when both endpoints and the midpoint are clear but the pair collides between samples.
- Require an undecided result when the pose budget runs out without a proof or a witness.
- For a provable gap near the limit, require a finite lower bound no greater than the independently known minimum. Repeat after translating both bodies far from the origin.
- Check a [clearance proof](../dynamics/clearance.md#exclude-a-pair) at an exact tie and on both sides of the limit. Include placements whose rounded center distances agree but whose exact gaps require different decisions.
- For placed spheres, require the reported gap inside the certified interval. Check its sign and nearest binary64 value against an independent calculation, including halfway cases. Match the verdict, minimum clearance, worst breach and witnesses to the corresponding times.
- Test two sphere pairs with unequal gaps that round alike, then an exact tie. Reverse the pairs and check the winning witness. For containment, include two corners that give the same rounded margin and verify that the outermost one wins.
- Rotate a mesh whose local detail is smaller than the spacing between representable coordinates at its placement. Check the link enclosure, swept bounds, pair distance and wall margin in both operand orders where supported. Compare the proof with direct readings.
- Place a sphere on each side of a closed face within one coordinate spacing. Check the side, signed gap, both witnesses and strict cutoff. Include an interior cut missed by all corners. Repeat after cycling triangle corners and compare with a fresh preparation.
- Permute two balls and two mesh walls with distinct signed margins that round alike. Check the winning wall and ball, the first exact tie and the compound lower bound against independent measurements.
- Place competing cuts in separate tree branches of an open mesh. Test both operand orders, strict rejection at the deepest face's gap and admission at the next larger representable cutoff. Verify the [passage decision](../dynamics/clearance.md#open-meshes) at the slack limit and on either side.
- Require common translation to dissipate no frictional energy.

## Cloth and soft bodies

- Increase the step count and require no visible change.
- Require invariance under mesh reflection and diagonal flips.

## Resumption

Compare fresh starts with settling omitted, disabled and requested. Check the initial shape and the unchanged asset. Include a simulated part on a carried body and a part that only follows it. Check the states, intervals and findings returned for each.

Require resumed and uninterrupted runs over the same interval to agree, including across ownership changes.

For a conflicting initial state, verify the [reported conflict and retained state](../dynamics/simulation.md#resume).
