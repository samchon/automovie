# Calibrate a camera

Seed the [fit](fitting.md) with a closed-form estimate from the [original detector pixels](../measurement/frames.md). Never assume a focal length.

For planar targets, use Zhang calibration. Report an indefinite matrix B. Never silently replace it with the nearest positive definite matrix.

Add a lens term only when coverage and [held-out views](../qualification/validation.md) determine it.

Admit the lens only on a disk where a bound proves strictly monotone correction. If the bound fails, leave the lens undecided. Never infer accuracy across the disk from monotonicity alone.
