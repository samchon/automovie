---
name: estimation
description: Fits cameras, lenses, sparse maps and shape parameters to admitted observations.
---

# Estimation

A fit finds parameters that explain the observations. [Qualification](../qualification/SKILL.md) decides what they may claim.

## Fit

- Fix every freedom the observations cannot see before solving, and name the gauge in the result. Keep the subject root in its own frame and give each view one rigid transform. Without a metric anchor, the unit is the baseline between the two views that started the map.
- Carry every unverified intrinsic as a nuisance column, even in a trial that fixes it. Share a camera block across views only with evidence of a common calibration.
- Seed from a closed form on the original detector pixels, never from an assumed focal length. For planar targets, apply [Zhang](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf), and never project an indefinite B silently onto the nearest positive matrix.
- Where a second pose explains the data almost as well, as for a flat target far away, keep `pose` and `alternatives` until another view decides.
- Accept a consensus only when the refit converges and leaves the inlier set unchanged. Preserve the reason for every rejected corner and view. Once refinement starts, never improve a trial by removing an observation.
- Require full undamped rank before each camera trial, because damping hides a singular camera mode.
- Hold each robust weight fixed during a step and judge the step by the full robust cost. Never compare costs across robust losses.

## Grow a map

Start a map from the view pair that fixes its points best, never from the order in which the views were given. After registering a view, refit all together and recheck every landmark's depth, reprojection error and parallax. If a check fails, drop the whole attempt, name it and keep the previous map. Never drop the failing landmark to pass. Views that no qualified observation ties to the map start another one with its own frame.

## Lens distortion

Add a term or keep a coefficient only when coverage and held-out views determine it. Admit a lens only on a disk where a bound proves the correction strictly monotone. A failed bound leaves the lens undecided, not rejected.

## Limits and cancellation

Limit only what has a meaning for the result: observations, random trials with the confidence they reach, iterations and sweeps. Offer totals of a whole run and memory limits as optional fields without a built-in number, and leave time to the caller. On a stop, keep what was found, report the reached confidence or last change, and name every view that was not tried.
