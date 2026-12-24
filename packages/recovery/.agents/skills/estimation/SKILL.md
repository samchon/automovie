---
name: estimation
description: Fits cameras, lenses, sparse maps and shape parameters to admitted observations.
---

# Estimation

A fit finds parameters that explain the observations. [Qualification](../qualification/SKILL.md) decides what they may claim.

- **Gauge:** name in the result what the observations cannot see. Keep the subject root in its own frame and give each view one rigid transform. Without a metric anchor, the unit is the baseline between the two views that started the map.
- **Intrinsics:** carry every unverified one as a nuisance column, even in a trial that fixes it. Share a camera block across views only with evidence of a common calibration.
- **Seed:** use a closed form on the original detector pixels, never an assumed focal length. For planar targets, apply [Zhang](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf), and never project an indefinite B silently onto the nearest positive matrix.
- **Ambiguity:** where a second pose explains the data almost as well, as for a flat target far away, keep `pose` and `alternatives` until another view decides.
- **Rejection:** preserve the reason for every rejected corner and view. Once refinement starts, never improve a trial by removing an observation.
- **Rank:** require full undamped rank before each camera trial, because damping hides a singular camera mode.
- **Cost:** never compare costs across robust losses.
- **Lens:** add a term only when coverage and held-out views determine it. Admit a lens only on a disk where a bound proves the correction strictly monotone. A failed bound leaves it undecided, not rejected.
- **Map:** start from the view pair that fixes its points best, never from the order of the views. When a landmark fails after a view is registered, drop the whole attempt, name it and keep the previous map. Never drop the landmark to pass. Views that no qualified observation ties to the map start another one with its own frame.
- **Limits:** limit only what has a meaning for the result, such as observations, iterations and random trials with the confidence they reach. Offer totals and memory limits as optional fields without a built-in number, and leave time to the caller. On a stop, keep what was found and name every view that was not tried.
