---
name: estimation
description: Fits cameras, lenses, sparse maps and shape parameters to admitted observations.
---

# Estimation

A fit finds parameters that explain the observations. [Qualification](../qualification/SKILL.md) decides what they may claim.

## Fix the gauge first

- Remove every freedom the observations cannot see before solving, and name the gauge in the result. A camera and a subject moving together are indistinguishable, so fix the subject root in its own frame and give each view one rigid transform. Without a metric anchor, the unit is the baseline between the two views that started the map.
- Carry every unverified intrinsic as a nuisance column, even in a trial that fixes it. Share a camera block across views only with evidence of a common calibration.

## Seed and refine

- Seed each solve from a closed form on the original detector pixels, never from an assumed generic focal length. For planar targets, apply [Zhang](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf). A free upper-triangular K needs at least three views and five independent constraints. Never project an indefinite B silently onto the nearest positive matrix.
- Where a second pose explains the data almost as well, as for a flat target far away or a flat scene, keep `pose` and `alternatives` until another view decides.
- Accept a consensus only when the refit converges and leaves the inlier set unchanged. Preserve the reason for every rejected corner and view. Once refinement starts, never improve a trial by removing an observation.
- Require full undamped rank before each camera trial, because damping cannot settle a singular camera mode.
- Weigh each residual block and its Jacobian by one declared error model. Hold each robust weight fixed during a step, judge the step by the full robust cost, and never compare costs across robust losses.

## Grow a map

Start a map from the view pair that fixes its points best, never from the order in which the views were given. Register each further view against landmarks the map already holds, then refit all together and recheck every landmark's depth, reprojection error and parallax. If a check fails, drop the whole attempt, name it and keep the previous map. Never drop the failing landmark to pass. Views that no qualified observation ties to the map start another one with its own frame.

## Lens distortion

Begin with the simplest supported model, and add a term only when coverage and held-out views support it. Remove or hold a coefficient that is not determined. Admit a lens only on a disk where a bound proves the correction strictly monotone. A failed bound leaves the lens undecided, not rejected. Check an inverted point by its forward residual on both the encoded and the decoded pixel.

## Limits and cancellation

Limit only what has a meaning for the result: observations, random trials with the confidence they reach, iterations and sweeps. Offer totals of a whole run and memory limits as optional fields without a built-in number, and leave time to the caller. Check a total before the step it counts, and poll cancellation in every trial, iteration, track and view. On a stop, keep what was found, report the reached confidence or last change, and name every view that was not tried.
