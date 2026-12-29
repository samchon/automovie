---
name: estimation
description: Fits cameras, lenses, sparse maps and shape parameters to admitted observations.
---

# Estimation

A fit finds parameters that explain the observations. [Qualification](../qualification/SKILL.md) decides what they may claim.

- Report which gauge freedoms the observations leave unresolved. Keep the subject root in its own frame. Give each view one rigid transform. Without a metric anchor, use the initial view pair's baseline as the unit.
- Carry every unverified intrinsic as a nuisance column, even in a trial that fixes it. Share a camera block across views only with evidence of a common calibration.
- Seed estimation from a closed form on the original detector pixels, never an assumed focal length. For planar targets, apply [Zhang](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf), and never project an indefinite B silently onto the nearest positive matrix.
- Where a second pose explains the data almost as well, as for a flat target far away, keep `pose` and `alternatives` until another view decides.
- Preserve the reason for every rejected corner and view. Once refinement starts, never improve a trial by removing an observation.
- Require full undamped rank before each camera trial, because damping hides a singular camera mode.
- Never compare costs across robust losses.
- Add a lens term only when coverage and held-out views determine it. Admit a lens only on a disk where a bound proves strictly monotone correction. If the bound fails, leave the lens undecided.
- Start a map with the pair that best fixes its points, regardless of view order. If a landmark fails after view registration, report and discard the whole attempt. Keep the previous map. Never drop the landmark to pass.
- Start a separate map with its own frame for views lacking a qualified observation tying them to the map.
- Limit only quantities meaningful to the result, such as observations, iterations and random trials with their achieved confidence. Make totals and memory limits optional with no built-in values. Leave time to the caller. On a [stop](../contracts/clauses.md#calculation-accuracy-and-efficiency), keep the results and name every untried view.
