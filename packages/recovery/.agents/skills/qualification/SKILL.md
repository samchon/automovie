---
name: qualification
description: Decides what a fitted or reconstructed result may claim, from held-out evidence, two-sided bounds and comparisons in both directions.
---

# Qualification

A converged fit proves only that the solver stopped. Check every claim apart from the cost that produced it.

## Report what was established

- Work on the observations that can be used, and name each one left out with its place.
- When no result meets the tolerance, return the closest with its residual. Give no value only when nothing usable is left.
- Return `complete` coverage, or `partial` with the established part, the undecided domains and their residual or bound. Report an exhausted budget or a failed start that established nothing as `failed`, never as `refused`.
- Never fill a missing domain with a default or a neighbour's value.
- Qualify coverage, fit and continuity separately, and name the samples behind every maximum.

## Hold out before fitting

Separate validation views or corners before the first fit. Score an accepted result on them without refitting the lens, and never discard a held-out error. An error beyond the tolerance is a finding beside the result. Without held-out evidence the error is `null`, never zero. A passing validation covers only the region and capture mode it measured.

### Learned corrections

Split the validation faces before training. Use one half to choose which corrections to enable, and report error on the other half and on the boundary faces separately. Enable a correction only when it beats both the uncorrected projection and the training-mean correction.

Return no correction outside the loss range seen in training, and charge the uncorrected error for each such case, so that abstaining cannot improve the score. Synthetic error says nothing about the accuracy on a photographed person.

## Qualify a field from two-sided rows

A field change is detectable when no admitted nuisance change can hide it. Use only the weighted two-sided measurement rows, without priors, damping or one-sided constraints. A garment envelope supplies an upper bound only. For a ratio, carry the common scale of its two lengths as a nuisance column.

Bound the smallest residual that nuisance changes can leave, from below by a dual projection under [Boyd and Vandenberghe, §5.1](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf) and from above by the bounded least-squares fit after [Stark and Parker](https://www.stat.berkeley.edu/~stark/Preprints/bvls.pdf). A lower bound above the threshold certifies separation, an upper bound at or below it proves a compensation, and anything else is undecided. Rank and condition numbers prove neither. Confirm a decision with recomputed finite profiles on both sides of the change.

Two spans whose endpoints err by at most e pixels separate only when their projected difference exceeds 4e. Upsampling a crop adds no detail.

## Compare in both directions

Follow the rules of [recovery from a mesh](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#recovery-from-a-mesh). Regenerate accepted parameters through the public path and measure them again independently.

Fix the observed sites, scale and camera pose before comparing candidates against photos. Score every candidate on all observed sites and never prefer one that loses a required site. Cut the regenerated surface at each marked height, because a correct width can occur at the wrong level.

## Test against known truth

Build counterexamples whose answer is known in closed form, such as a scale ambiguity, a coplanar or parallel capture and a clothed caliper that removes the target derivative. Assert the finding or undecided result as strictly as a success.
