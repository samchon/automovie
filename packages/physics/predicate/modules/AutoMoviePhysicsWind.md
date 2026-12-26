# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IBend.angle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path's names and doc know a kind of object: `IBranch`, `ILeaves`, `sway`, `leaves` and the refusal kind `branch` (`src/physics/dynamics/AutoMoviePhysicsWind.ts:30`, `:136`, `:175`). Repair: name them for the mechanics, a tapered cantilever and a pivoting plate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Habel, Kusternig and Wimmer 2009, section 4.2, cited at `src/physics/dynamics/AutoMoviePhysicsWind.ts:205-206`, gives the slope of a tapered cantilever.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A function of the bound bend and the ratio.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/wind/prepareBranchSway.ts` refuses non-finite ratios and ratios outside `[0, 1]` by throwing `RangeError`, as `AutoMoviePhysicsWind.IBend.angle` documents.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBranchSway.test.ts` and `prepareWindField.test.ts` rescale length, time, and mass together through `AutoMoviePhysicsWind.prepare`, `sway`, and `leaves` and verify refused `NaN`/out-of-range inputs (`RangeError` on `angle()` and findings on `prepare`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IField.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It reads a point and a second and returns the velocity of air. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The Kaimal spectrum (TurbSim v2 eq. 23), Tessendorf (2004), NREL eq. 4-2, and Shinozuka & Deodatis (*Applied Mechanics Reviews* 44(4), 1991) are cited in `drawGusts.ts:9-23`: 16 dimensionless log-spaced bands over `f_L ∈ [1/64, 64]` (6 octaves each side of `L`) capture `> 96%` of the analytical Kaimal variance and rescale strictly as `1 / L` under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The gust waves are drawn once per prepared wind from its seed. Equal reads give equal velocities.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/wind/readWind.ts:15-55` validates finite mean velocity, density, shear, and gusts, refusing `NaN` or infinite values with named findings and falling back to still air for invalid mean velocity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBranchSway.test.ts` and `prepareWindField.test.ts` rescale length, time, and mass together through `AutoMoviePhysicsWind.prepare`, `sway`, and `leaves` and verify refused `NaN`/out-of-range inputs (`RangeError` on `angle()` and findings on `prepare`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.ILeaves.peak

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path's names and doc know a kind of object: `IBranch`, `ILeaves`, `sway`, `leaves` and the refusal kind `branch` (`src/physics/dynamics/AutoMoviePhysicsWind.ts:30`, `:136`, `:175`). Repair: name them for the mechanics, a tapered cantilever and a pivoting plate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The bound is the tip turn of the cantilever of Habel, Kusternig and Wimmer 2009 under all gusts at once, as `src/physics/dynamics/AutoMoviePhysicsWind.ts:146-156` states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A function of the prepared numbers and `top`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

It is an upper bound and loosens nothing; refusals of the wind and beam are told by `leaves`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBranchSway.test.ts` and `prepareWindField.test.ts` rescale length, time, and mass together through `AutoMoviePhysicsWind.prepare`, `sway`, and `leaves` and verify refused `NaN`/out-of-range inputs (`RangeError` on `angle()` and findings on `prepare`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.leaves

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path's names and doc know a kind of object: `IBranch`, `ILeaves`, `sway`, `leaves` and the refusal kind `branch` (`src/physics/dynamics/AutoMoviePhysicsWind.ts:30`, `:136`, `:175`). Repair: name them for the mechanics, a tapered cantilever and a pivoting plate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`drawGusts.ts:9-23` cites Shinozuka & Deodatis (1991) and Kaimal variance capture (`> 96%` over `f_L ∈ [1/64, 64]`, 16 dimensionless log bands), and `measureBranchBeam.ts:49-54` cites Munson, Okiishi, Huebsch & Rothmayer (7th ed., ch. 9, Fig. 9.21) and Hoerner (1965, ch. 3) for the dimensionless subcritical circular-cylinder drag coefficient `C_D = 1` (`10^3 <= Re <= 10^5`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The result belongs to the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`readWind.ts` now refuses non-finite mean velocity, but the default drag of 1 (`measureBranchBeam.ts:49`) is still assumed without a finding. Repair: tell the assumed drag.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBranchSway.test.ts` and `prepareWindField.test.ts` rescale length, time, and mass together through `AutoMoviePhysicsWind.prepare`, `sway`, and `leaves` and verify refused `NaN`/out-of-range inputs (`RangeError` on `angle()` and findings on `prepare`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The export's errors are typed `RefusalKind = "gusts" | "branch"` (`src/physics/dynamics/AutoMoviePhysicsWind.ts:175`, `:191`), so a wind knows a branch. Repair: give the wind its own refusal kinds.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The Kaimal spectrum (TurbSim v2 eq. 23), Tessendorf (2004), NREL eq. 4-2, and Shinozuka & Deodatis (*Applied Mechanics Reviews* 44(4), 1991) are cited in `drawGusts.ts:9-23`: 16 dimensionless log-spaced bands over `f_L ∈ [1/64, 64]` (6 octaves each side of `L`) capture `> 96%` of the analytical Kaimal variance and rescale strictly as `1 / L` under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Equal winds give equal fields.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/wind/readWind.ts:15-55` validates finite mean velocity, density, shear, and gusts, refusing `NaN` or infinite values with named findings and falling back to still air for invalid mean velocity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBranchSway.test.ts` and `prepareWindField.test.ts` rescale length, time, and mass together through `AutoMoviePhysicsWind.prepare`, `sway`, and `leaves` and verify refused `NaN`/out-of-range inputs (`RangeError` on `angle()` and findings on `prepare`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.sway

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path's names and doc know a kind of object: `IBranch`, `ILeaves`, `sway`, `leaves` and the refusal kind `branch` (`src/physics/dynamics/AutoMoviePhysicsWind.ts:30`, `:136`, `:175`). Repair: name them for the mechanics, a tapered cantilever and a pivoting plate.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Habel, Kusternig and Wimmer 2009 is cited (`AutoMoviePhysicsWind.ts:205-206`), `drawGusts.ts:9-23` cites Shinozuka & Deodatis (1991) and Kaimal variance capture (`> 96%` over `f_L ∈ [1/64, 64]`, 16 dimensionless log bands), and `measureBranchBeam.ts:49-54` cites Munson et al. (7th ed., ch. 9, Fig. 9.21) and Hoerner (1965, ch. 3) for the dimensionless subcritical circular-cylinder drag coefficient `C_D = 1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The sway belongs to the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`readWind.ts` now refuses non-finite mean velocity, but a custom field is read as a quasi-static load (`src/internal/wind/prepareBranchSway.ts:103-117`) and a drag of 1 is assumed without findings. Repair: tell the assumptions.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBranchSway.test.ts` and `prepareWindField.test.ts` rescale length, time, and mass together through `AutoMoviePhysicsWind.prepare`, `sway`, and `leaves` and verify refused `NaN`/out-of-range inputs (`RangeError` on `angle()` and findings on `prepare`), verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
