---
name: qualification
description: Decides what a fitted or reconstructed result may claim, from held-out evidence, two-sided bounds and comparisons in both directions.
---

# Qualification

A converged fit proves only that the solver stopped. Every claim needs its own evidence, checked apart from the cost that produced it.

## Report what was established

Return the coverage or the termination that the result contract defines. Coverage is `complete`, or `partial` with the established part and named omissions. Termination is `refused` with located reasons, `failed` or `cancelled`, even when the run returns usable output. Refuse only under [accept](../../../../../.agents/skills/optimization/solving.md#accept). Report an exhausted budget or a failed start, which that rule leaves undecided, never as `refused`. When part of the output is established, return `partial` and name the undecided domains with their residual or bound. Otherwise return `failed` with the residual or bound, and with the last attempt as its value only when one exists. Never fill a missing domain with a default or a neighbour's value.

Qualify coverage, fit and continuity separately. A complete coverage report says nothing about tolerance, and a met tolerance says nothing about smoothness across a shared boundary. Keep the plane allowance, the observation fit error and the approximation error as separate quantities.

Name the samples behind every maximum. Claim a bound between samples only under [interval checks](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval).

## Hold out before fitting

Separate validation views or corners from training before the first fit. Freeze the lens for a held-out view, fit its pose only from its own anchors and score the unused corners. Never discard a held-out error, and refuse when it exceeds tolerance.

Reproject an accepted result without refitting it. A passing validation covers only the region and capture mode it measured.

### Learned corrections

Split the validation faces before training. Use one half to choose which corrections to enable and report error on the other half and on the boundary faces separately. Enable a correction only when it beats both the uncorrected projection and the training-mean correction.

Return no correction outside the loss range seen in training. Charge the uncorrected error for each such case, so that abstaining cannot improve the score. Synthetic error says nothing about the accuracy on a photographed person.

## Qualify a field from two-sided rows

A field change is detectable when no admitted nuisance change can hide it. Use only the robust weighted two-sided measurement rows. Exclude priors, damping and every one-sided constraint, active or not. A garment envelope supplies an upper bound only, reported separately and never as two-sided support.

Bound the smallest residual that nuisance changes, each within its physical radius, can leave on the target column. Take the lower bound from a dual projection under [Boyd and Vandenberghe, §5.1](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf), keeping the best floor over the free residual, the feasible faces and the final feasible point. Take the upper bound at a feasible point of the bounded least-squares fit after [Stark and Parker](https://www.stat.berkeley.edu/~stark/Preprints/bvls.pdf).

A lower bound above the detection threshold certifies separation. An upper bound at or below it proves that an admitted compensation suffices. Overlapping bounds are undecided.

Round every product, sum and division outward. When a dot-product interval contains zero, test exact cancellation on the binary64 product grid. A coordinate with an unknown or unbounded radius admits every finite change, so any direction that uses it needs exact orthogonality. Refuse the screen on overflow.

Rank and condition numbers are diagnostics, not sensitivity. A vanishing free residual can still be unreachable inside the box, and a full-rank design can still hide the target inside it. No screen outcome proves calibration, nonlinear observability or uniqueness. Confirm a decision with recomputed finite profiles on both sides of the change.

For a ratio, carry the common scale of its numerator and denominator as a nuisance column, and require the admitted reference interval to contain every permitted scale change.

## Require native resolution

Endpoint errors of at most e pixels give a span error of at most 2e, so two candidate spans separate only when the projected change exceeds 4e. For a frontoparallel equal-depth pair of physical span W and requested difference ΔW, require a native span U > 4eW/ΔW. Report native sample spacing at the detector and in the original image. Upsampling a crop adds no independent detail. Profile the actual joint projections for different depths or uncertain pose instead of applying a pixel cutoff.

## Compare in both directions

Compare every reconstruction with its retained source under [comparison and correction](../../../../../.agents/skills/3d-modeling/crafting/recovery.md#comparison-and-correction).

Regenerate accepted parameters through the public path and measure them again independently. Edit a parameter, restore it and compare the result with the original, so that an edit leaves no residue.

### Candidates against photos

Fix the observed sites, scale and camera pose before comparing candidates. Score every candidate on all observed sites and refuse one that loses a required site. Only the observation may exclude pixels. An empty site set or mask union has no score.

Cut the regenerated surface at each marked height instead of trusting a matching parameter. Compare the height as well as the width, because a correct width can occur at the wrong level. An ambiguous torso section supplies no width.

## Test against known truth

Build synthetic counterexamples whose answer is known in closed form: a scale ambiguity whose design annihilates the all-ones vector, a coplanar or parallel capture that must fail rank, and a clothed caliper that removes the target derivative. Assert the refusal or undecided result as strictly as a success.
