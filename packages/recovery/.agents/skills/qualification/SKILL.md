---
name: qualification
description: Decides what a fitted or reconstructed result may claim, from held-out evidence, two-sided bounds and comparisons in both directions.
---

# Qualification

A converged fit proves only that the solver stopped. Check every claim apart from the cost that produced it.

Never tune a seed, weight or threshold to fit one photo or object. Correct the camera or shape model, or name the missing evidence. Check the change on observations it did not use.

- Return `complete` coverage, or `partial` with the established part, the undecided domains and their residual or bound. Report an exhausted budget or a failed start that established nothing as `failed`, never as `refused`.
- Never fill a missing domain with a default or a neighbor's value.
- Set aside validation views or corners before the first fit. Score the result on them without refitting the lens. Never discard a held-out error. Report errors beyond tolerance alongside the result. Without held-out evidence, return `null` for error, never zero. Validation covers only the measured region and capture mode.

## Learned corrections

After changing the face sampler, training law or packaged coefficients, reproduce the model locally with `pnpm --filter @automovie/recovery check:face <absolute-hm08-asset-dir>`. Use a clean CC0 HM08 asset checkout matching [the HM08 design](../../../scripts/photo-training/mpfb/HM08_BODY_DESIGN.ts).

- Split the validation faces before training. Use one half to choose which corrections to enable, and report error on the other half and on the boundary faces separately.
- Enable a correction only when it beats both the uncorrected projection and the training-mean correction.
- Return no correction outside the loss range seen in training, and charge the uncorrected error for each such case, so that abstaining cannot improve the score.
- Synthetic error says nothing about the accuracy on a photographed person.

## Qualify a field from two-sided rows

A field change is detectable when no admitted nuisance change can hide it. Use only the weighted two-sided measurement rows, without priors, damping or one-sided constraints. A garment envelope supplies an upper bound only. For a ratio, carry the common scale of its two lengths as a nuisance column.

Bound the smallest residual left by nuisance changes. Use a dual projection for the lower bound under [Boyd and Vandenberghe, §5.1](https://web.stanford.edu/~boyd/cvxbook/bv_cvxbook.pdf) and bounded least squares for the upper bound after [Stark and Parker](https://www.stat.berkeley.edu/~stark/Preprints/bvls.pdf). Rank and condition numbers prove neither separation nor compensation.

- A lower bound above the threshold certifies separation.
- An upper bound at or below the threshold proves compensation.
- Otherwise the result is undecided.

Two spans whose endpoints err by at most e pixels separate only when their projected difference exceeds 4e.

## Compare

- Regenerate accepted parameters through the public path and measure them again under [recovery from a mesh](../../../../../.agents/skills/3d-modeling/crafting/lofting.md#recovery-from-a-mesh).
- Fix the observed sites, scale and camera pose before comparing candidates against photos. Never prefer a candidate that loses a required site.
- Cut the regenerated surface at each marked height, because a correct width can occur at the wrong level.
- Test on cases whose answer is known, such as a scale ambiguity, a coplanar capture and a clothed caliper that removes the target derivative. Assert the undecided result as strictly as a success.
