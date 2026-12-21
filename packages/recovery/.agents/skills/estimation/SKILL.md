---
name: estimation
description: Fits cameras, lenses, sparse maps and shape parameters to admitted observations with a fixed gauge, robust residuals and damped steps.
---

# Estimation

A fit finds parameters that explain the admitted observations. It never decides what those parameters may claim; [qualification](../qualification/SKILL.md) does.

## Fix the gauge first

Remove every freedom the observations cannot see before solving. A camera and a subject moving together are indistinguishable, so fix the subject root in its own frame and give each view one relative rigid transform, without a redundant global body transform. Parameterize articulation separately.

Without a metric anchor the map gauge is the unit baseline between views zero and one, and every length is relative to it. Name the gauge in the result. A numerical gauge supports no conclusion about a physical anchor.

Carry every unverified intrinsic as a nuisance column, even in a trial that fixes it. Share a camera block across views only with evidence of a common calibration. A known camera mode, such as zero skew or equal focal scales, must survive every crop and resize.

## Initialize from closed forms

Seed each solve from a closed form on the original detector pixels, never from an assumed generic focal length.

- Planar targets: fit a normalized homography per view under an explicit trial ceiling, then apply [Zhang](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf) with one common image similarity. A free upper-triangular K needs at least three views and five independent constraints. Reject parallel or poorly spread orientations even when noise adds rank.
- Recover K by Cholesky only from a positive definite B. If B is indefinite, initialize again; never project it silently onto the nearest positive matrix.
- Planar poses: choose the sign that puts the board in front of the camera and require positive depth at every retained corner.
- Calibrated noncoplanar sets of six or more points: use resection.
- Relative pairs: use epipolar consensus on eight or more matches. Score all four pose branches on the same inliers. Refuse a tie in positive-depth counts, low parallax or a homography whose share of the inliers reaches the policy's overlap limit.
- Views with a supplied orientation, such as upright figures: unproject two anchor sites and solve their depths by least squares. Both depths must be positive and the rays well conditioned. Check a third site away from the anchor line. If no seed survives, return the view as unresolved.

Consensus samples distinct, non-degenerate sets and refits the inliers. For resection and relative pairs, accept a result only when the final refit converges, leaves the inlier set unchanged and the trial count meets the target for that set. Preserve the reason for every rejected corner and view. Once refinement starts, never improve a trial by removing an observation.

## Weigh residuals

Whiten each residual block and its Jacobian by the same declared observation error model. Without a statistical noise model, use bounded-error sensitivity instead of a likelihood.

Each solve has its own robust loss. With s the squared residual norm, c the declared robust scale and w the area share of a surface probe:

| Solve | Block | Cost | Squared row weight |
| --- | --- | --- | --- |
| Board calibration | Pixel pair | c² log(1 + s/c²)/2 | 1/(1 + s/c²) |
| Relative pair | Signed Sampson error | c²(√(1 + s/c²) − 1) | 1/√(1 + s/c²) |
| Resection and map | Pixel pair | c²(√(1 + s/c²) − 1) | 1/√(1 + s/c²) |
| Metaball | Density or scaled normal component | w log(1 + s) | w/(1 + s) |

Multiply residual and Jacobian by the same root weight and hold it fixed during the step. Apply no second-order corrector, because these losses have nonpositive curvature. Never compare costs across losses.

## Step and accept

Require full undamped rank before each camera trial. Damping cannot settle a singular camera mode; fix the gauge or add independent constraints instead. A metaball block may be rank-deficient, because its damping only bounds the update.

Evaluate the actual decrease with the full robust cost. Reject invalid geometry, a required point moving behind a camera and any trial that changes support. Give exhausted iterations, an exhausted trust region and the solver's own arithmetic overflow separate stop reasons. Report a nonstationary stop apart from coverage.

Fit focal lengths in logarithmic coordinates.

### Board calibration

Factor the undamped design once per accepted state, in column-scaled coordinates, and reuse the factorization for every damped retry. Relinearize only after an accepted step.

Follow the [Ceres Levenberg–Marquardt](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/levenberg_marquardt_strategy.cc#L158-L176) policy, written as damping, the reciprocal of the trust radius. Start at 10⁻⁴. Predict the decrease from the identically weighted rows without damping and reject a nonpositive prediction. Accept a step only when the actual-to-predicted gain exceeds 10⁻³, written as a plain `>` test, then scale damping by max(1/3, 1 − (2ρ − 1)³), floored at 10⁻¹⁶. On rejection multiply damping by a factor that starts at two and doubles until the next acceptance. Damping at 10³² means the trust region is exhausted.

### Relative pair, resection and map

Start at 10⁻³ and accept any strict decrease. Divide damping by three on acceptance and multiply it by ten on rejection. Stop at 10⁻⁸ on the scaled gradient, the step norm or the cost decrease relative to max(1, cost). An exhausted iteration budget leaves the fit unconverged.

The plain map fit does not enforce the pixel limit. Request the feasible fit when every accepted step must keep it. That fit refuses a start that breaks a depth, pixel or parallax limit. Its damping stays fixed unless adaptive regularization is requested. Only a certified direction can end it as a stationary point.

### Metaball

Update the centre and radius of one ball at a time. Start at 10⁻³ and accept only a strict decrease of the whole component's cost. Divide damping by ten on acceptance and multiply it by ten after each sweep that rejects every ball. Add a ball inward of the worst uncovered probe after four such sweeps, or at once when no ball reaches that probe. Stop when four sweeps fail and no ball can be added.

## Grow a map

Seed a map from views zero and one. Register each further view against landmarks the accepted map already holds, then refit all cameras and landmarks together. Recheck every landmark's depth, reprojection error and parallax after the fit. Repeat until growth adds nothing.

Commit the view, its landmarks and the refit together. If any check fails, refuse the whole attempt and keep the previous map. Never drop the failing landmark to pass.

## Lens distortion

Begin with the simplest supported model and add a term only when coverage and held-out views support it. A low validation residual alone never justifies fixing distortion elsewhere.

Admit a lens only on a disk where the correction is injective. For the Brown model up to radius R, 3|k₁|R² + 5|k₂|R⁴ + 8R(|p₁| + |p₂|) < 1, evaluated with outward rounding, proves strict monotonicity. A failed bound leaves the lens undecided, not rejected. Invert a point by the contraction x′ = y − d(x), then check the forward residual on the encoded and decoded pixel and that its radius stays inside the disk.

## Budget and cancellation

Charge pixels, tensors, design entries, trials and sweeps against the caller's budget before allocating them. Poll cancellation between bounded units of work. On a stop, return a typed diagnostic with the observations already completed and the last committed map or accepted metaball field. Claim no pose that has not passed its checks. A refused lens calibration returns no lens. A thrown error is reserved for invalid input and broken invariants.
