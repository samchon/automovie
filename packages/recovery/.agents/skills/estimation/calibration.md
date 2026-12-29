# Calibrate a camera

Seed the [fit](fitting.md) with a closed-form estimate from the [original detector pixels](../measurement/frames.md). Never assume a focal length.

For planar targets, use [Zhang's calibration method](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/tr98-71.pdf). Report an indefinite matrix B. Never silently replace it with the nearest positive definite matrix.

Add a lens term only when coverage and [held-out views](../qualification/validation.md) determine it.

Admit the lens only on a disk where a bound proves strictly monotone correction. If the bound fails, leave the lens undecided. Monotonicity alone does not establish accuracy across the disk.
