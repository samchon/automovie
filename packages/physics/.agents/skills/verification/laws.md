# Verify physical laws

Exercise each regime the law covers.

## Scaling

Rescale length, mass and time in every input, including tolerances. Require each result to scale by its own units within rounding error. For a larger deviation, check for an undeclared constant.

## Contact and clearance

- Require a collision witness when both endpoints and the midpoint are clear but the pair collides between samples.
- Require an undecided result when the pose budget runs out without a proof or a witness.
- For a provable gap near the limit, require a finite lower bound no greater than the independently known minimum. Repeat after translating both bodies far from the origin.
- Require common translation to dissipate no frictional energy.

## Cloth and soft bodies

- Increasing the step count must produce no visible change.
- Require invariance under mesh reflection and diagonal flips.

## Resumption

Require resumed and uninterrupted runs over the same interval to agree, including across ownership changes.

For a conflicting initial state, verify the [reported conflict and retained state](../dynamics/simulation.md#resume).
