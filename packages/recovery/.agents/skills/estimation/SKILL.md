---
name: estimation
description: Fits cameras, lenses and shape parameters to admitted observations with a fixed gauge, robust whitened residuals and damped steps.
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
- Calibrated noncoplanar sets of six or more points: use resection. Relative pairs: use epipolar consensus. Test both planar pose signs and positive depths, and keep competing converged branches.
- Upright figures: unproject the head and foot endpoints and solve their two depths by least squares. Both depths must be positive and the rays well conditioned. If no seed survives, return the view as unresolved.

Consensus samples distinct, non-degenerate minimal sets and refits the inliers. Preserve the reason for every rejected corner and view. Never improve a trial by removing an observation.

## Weigh residuals

Whiten each residual block and its Jacobian by the same declared observation error model. Without a statistical noise model, use bounded-error sensitivity instead of a likelihood.

Use the Cauchy loss per correspondence. With s the squared whitened norm, c the declared robust scale and a the fixed support weight, the block cost is a c² log(1 + s/c²)/2. For the local quadratic multiply residual and Jacobian by √(a/(1 + s/c²)) and hold that weight fixed during the step. The second-order corrector does not apply, because the Cauchy loss has nonpositive curvature.

## Step and accept

Require full undamped rank before each trial. Damping cannot settle a singular camera mode; fix the gauge or add independent constraints instead.

Factor the undamped design once per accepted state, in column-scaled coordinates, and reuse the factorization for every damped retry. Relinearize only after an accepted step.

Follow the [Ceres Levenberg–Marquardt](https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/levenberg_marquardt_strategy.cc#L158-L176) policy, written as damping, the reciprocal of the trust radius. Start at 10⁻⁴. Accept a step only when the actual-to-predicted gain is finite and above 10⁻³, then scale damping by max(1/3, 1 − (2ρ − 1)³), floored at 10⁻¹⁶. On rejection multiply damping by a factor that starts at two and doubles until the next acceptance. Damping at 10³² means the trust region is exhausted.

Evaluate the actual decrease with the full robust cost and predict it from the identically weighted rows without damping. Reject a nonpositive prediction, a nonpositive gain, invalid geometry, a required point moving behind a camera and any trial that changes support. Give exhausted iterations, an exhausted trust region and invalid arithmetic separate stop reasons. Report a nonstationary stop apart from coverage.

Fit positive quantities such as focal lengths in logarithmic coordinates.

## Lens distortion

Begin with the simplest supported model and add a term only when coverage and held-out views support it. A low validation residual alone never justifies fixing distortion elsewhere.

Admit a lens only on a disk where the correction is injective. For the Brown model up to radius R, 3|k₁|R² + 5|k₂|R⁴ + 8R(|p₁| + |p₂|) < 1, evaluated with outward rounding, proves strict monotonicity. A failed bound is inconclusive, not a rejection of the lens. Invert a point by the contraction x′ = y − d(x), then check the forward residual on the encoded and decoded pixel and that its radius stays inside the disk.

## Budget and cancellation

Charge pixels, tensors, design entries, trials and sweeps against the caller's budget before allocating them. Poll cancellation between bounded units of work. On a stop, return the last accepted state with a typed diagnostic. A thrown error is reserved for invalid input and broken invariants.
