---
name: estimation
description: Fits cameras, lenses, sparse maps and shape parameters to admitted observations with a fixed gauge, robust residuals and damped steps.
---

# Estimation

A fit finds parameters that explain the admitted observations. It never decides what those parameters may claim. [Qualification](../qualification/SKILL.md) decides that.

## Fix the gauge first

Remove every freedom the observations cannot see before solving. A camera and a subject moving together are indistinguishable, so fix the subject root in its own frame and give each view one relative rigid transform, without a redundant global body transform. Parameterize articulation separately.

Without a metric anchor the map gauge is the unit baseline between the two views that started the map, and every length is relative to it. Name the gauge in the result. A numerical gauge supports no conclusion about a physical anchor.

Carry every unverified intrinsic as a nuisance column, even in a trial that fixes it. Share a camera block across views only with evidence of a common calibration. A known camera mode, such as zero skew or equal focal scales, must survive every crop and resize. Fit focal lengths in logarithmic coordinates.

## Initialize from closed forms

Seed each solve from a closed form on the original detector pixels, never from an assumed generic focal length.

- Planar targets: fit a normalized homography per view under an explicit trial ceiling, then apply [Zhang](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf) with one common image similarity. A free upper-triangular K needs at least three views and five independent constraints. Reject orientations that are parallel or that supply fewer independent constraints than K needs, even when noise adds rank.
- Recover K by Cholesky only from a positive definite B. If B is indefinite, initialize again. Never project it silently onto the nearest positive matrix.
- Planar poses: choose the sign that puts the board in front of the camera and require positive depth at every retained corner.
- Calibrated sets of four or more points that do not lie on one line, flat or not: use resection. A flat set far away can fit a second pose almost as well; decide between `pose` and `alternatives` by another view or other points.
- Relative pairs: use epipolar consensus on six or more matches. Score all four pose branches on the same inliers. Refuse a tie in positive-depth counts, parallax below the policy minimum or a pair that a turn of the camera alone explains. A flat scene can leave two motions; keep `pose` and `alternatives` until a further view decides.
- Views with a supplied orientation, such as upright figures: unproject two anchor sites and solve their depths by least squares. Both depths must be positive and the two anchor rays must not be parallel. Check a third site away from the anchor line. If no seed survives, return the view as unresolved.

Consensus samples distinct, non-degenerate sets and refits the inliers. For resection and relative pairs, accept a result only when the final refit converges, leaves the inlier set unchanged and the trial count meets the target for that set. Preserve the reason for every rejected corner and view. Once refinement starts, never improve a trial by removing an observation.

## Weigh residuals

Whiten each residual block and its Jacobian by the same declared observation error model. Without a statistical noise model, use bounded-error sensitivity instead of a likelihood.

Give each solve its own robust loss. Multiply residual and Jacobian by the same root weight and hold it fixed during the step. Apply no second-order corrector to a loss with nonpositive curvature. Never compare costs across losses.

## Step and accept

Require full undamped rank before each camera trial. Damping cannot settle a singular camera mode. Fix the gauge or add independent constraints instead. A metaball block may be rank-deficient, because its damping only bounds the update.

Evaluate the actual decrease with the full robust cost. Reject invalid geometry, a required point moving behind a camera and any trial that changes support. Give exhausted iterations, an exhausted trust region and the solver's own arithmetic overflow separate stop reasons. Report a nonstationary stop apart from coverage. Report an exhausted iteration budget or trust region under [report what was established](../qualification/SKILL.md#report-what-was-established), never as a refusal.

### Board calibration

Factor the undamped design once per accepted state, in column-scaled coordinates, and reuse the factorization for every damped retry. Relinearize only after an accepted step. Predict the decrease from the identically weighted rows without damping and reject a nonpositive prediction.

### Relative pair, resection and map

Pass `withinPixelLimit` when every observation must keep the pixel limit. Read `pixelLimit` of the report: `gapPx2` says how much a better map could still gain.

### Metaball

Update the centre and radius of one ball at a time, and accept only a strict decrease of the whole component's cost.

## Grow a map

Start a map from the view pair that fixes its points best: count the inliers and weigh them by the squared sine of the median ray angle. The order in which the views were given never decides. If the pair takes in no third view, try the next one. Register each further view against landmarks the accepted map already holds, then refit all cameras and landmarks together. Recheck every landmark's depth, reprojection error and parallax after the fit. Repeat until growth adds nothing. Views that no qualified observation ties to the map start another one with its own frame.

Commit the view, its landmarks and the refit together. If any check fails, refuse the whole attempt and keep the previous map. Never drop the failing landmark to pass.

## Lens distortion

Begin with the simplest supported model and add a term only when coverage and held-out views support it. A low validation residual alone never justifies fixing distortion elsewhere. The calibration gives every coefficient with its standard deviation. Remove a coefficient that is not determined, or hold it, and compare the held-out error.

Admit a lens only on a disk where a sufficient bound, evaluated with outward rounding, proves the correction strictly monotone. A failed bound leaves the lens undecided, not rejected. Invert a point by fixed-point contraction, then check the forward residual on the encoded and decoded pixel and that its radius stays inside the disk.

## Limits and cancellation

Limit only what has a meaning for the result: observations, random trials with the confidence they reach, iterations and sweeps. When a limit is reached, report it with the reached confidence or the last change and keep what was found. Never count arithmetic by hand.

Offer totals of a whole run and memory limits as optional fields without a built-in number. A total stops the run at the same step on every machine, which a clock does not. Check it before the step it counts.

Time is the caller's. Poll cancellation once for each trial, iteration, track and view. On a stop, return a typed diagnostic with the observations already completed and the last committed map or accepted metaball field, and name every view that was not tried. Claim no pose that has not passed its checks. A refused lens calibration returns no lens.

State the bytes of large matrices by a function of the sizes that a test compares with the arrays really allocated.
