# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IBend.angle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It reads a ratio of the length of a bent beam. The path speaks of a tapered cantilever (`ICantilever`), its load and its mode (`src/internal/wind/prepareBeamSway.ts`), and names no kind of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Habel, Kusternig and Wimmer 2009, section 4.2, cited at `src/physics/dynamics/AutoMoviePhysicsWind.ts:215-216`, gives the slope of a tapered cantilever.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A function of the bound bend and the ratio.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/wind/prepareBeamSway.ts` refuses non-finite ratios and ratios outside `[0, 1]` by throwing `RangeError`, as `AutoMoviePhysicsWind.IBend.angle` documents.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBeamSway.test.ts` reads the angle of a cylinder and of a taper along the length, rescales length, time and mass together, and checks the `RangeError` for ratios outside `[0, 1]`.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IField.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It reads a point and a second and returns the velocity of air. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The Kaimal spectrum (TurbSim v2 eq. 23), Tessendorf (2004), NREL eq. 4-2, and Shinozuka & Deodatis (*Applied Mechanics Reviews* 44(4), 1991) are cited in `drawGusts.ts:9-25`: 16 dimensionless log-spaced bands over `f_L ∈ [1/64, 64]` (6 octaves each side of `L`) hold 92% of the variance of the spectrum, are scaled together to the stated intensity, and rescale strictly as `1 / L` under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The gust waves are drawn once per prepared wind from its seed. Equal reads give equal velocities.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/wind/readWind.ts:15-55` validates finite mean velocity, density, shear, and gusts, refusing `NaN` or infinite values with named findings and falling back to still air for invalid mean velocity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareWindField.test.ts` reads steady, gusty, sheared and calm winds, and `prepareBeamSway.test.ts` rescales the field in length, time and mass.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.IPlates.peak

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It bounds the turn of a rigid plate on a tapered beam below a height. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The bound is the tip turn of the cantilever of Habel, Kusternig and Wimmer 2009 under all gusts at once, as `src/physics/dynamics/AutoMoviePhysicsWind.ts:125-162` states.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A function of the prepared numbers and `top`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

It is an upper bound and loosens nothing; findings of the wind and beam are told by `plates`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/preparePlateSway.test.ts` compares the bound with two minutes of turns in three places and at two heights, and `prepareBeamSway.test.ts` rescales it in length, time and mass.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.plates

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It reads a tapered beam with the area of the plate it carries (`IBeam.area`) and a wind. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`drawGusts.ts:9-25` cites Shinozuka & Deodatis (1991) and states the share of the Kaimal variance that its 16 dimensionless log bands hold, and `measureBeam.ts:13-19` cites Munson, Okiishi, Huebsch & Rothmayer (7th ed., ch. 9, Fig. 9.21) and Hoerner (1965, ch. 3) for the dimensionless subcritical circular-cylinder drag coefficient `C_D = 1` (`10^3 <= Re <= 10^5`). `AutoMoviePhysicsWind.ts:204-246` states the methods of cantilever and plate and where they end.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The result belongs to the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Numbers without a meaning are told as errors by `readWind.ts` and `measureBeam.ts`, a drag that nobody states as a warning (`measureBeam.ts:69-74`), and the numbers of the rest stand beside them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/preparePlateSway.test.ts` compares the plate with `sway` in three places and directions, reads still, steady, sheared and gusty winds and checks its findings, and `prepareBeamSway.test.ts` rescales it in length, time and mass.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It reads a mean, a shear, gusts and a density. Its findings are about the `wind` or the `beam` in it (`RefusalKind`), and no kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The Kaimal spectrum (TurbSim v2 eq. 23), Tessendorf (2004), NREL eq. 4-2, and Shinozuka & Deodatis (*Applied Mechanics Reviews* 44(4), 1991) are cited in `drawGusts.ts:9-25`: 16 dimensionless log-spaced bands over `f_L ∈ [1/64, 64]` (6 octaves each side of `L`) hold 92% of the variance of the spectrum, are scaled together to the stated intensity, and rescale strictly as `1 / L` under length-unit changes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Equal winds give equal fields.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/internal/wind/readWind.ts:15-55` validates finite mean velocity, density, shear, and gusts, refusing `NaN` or infinite values with named findings and falling back to still air for invalid mean velocity.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareWindField.test.ts` reads steady, gusty, sheared and calm winds and checks the finding of each number without a meaning, and `prepareBeamSway.test.ts` rescales length, time and mass together.

- satisfied: true

# src/physics/dynamics/AutoMoviePhysicsWind.ts#AutoMoviePhysicsWind.sway

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

It reads a tapered cantilever (`ICantilever`) and a field of velocity. No kind of object is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Habel, Kusternig and Wimmer 2009 is cited (`AutoMoviePhysicsWind.ts:215-216`) with the slopes up to which the method holds (`:210-213`), `drawGusts.ts:9-25` cites Shinozuka & Deodatis (1991) and states the share of the Kaimal variance that its 16 dimensionless log bands hold, and `measureBeam.ts:13-19` cites Munson et al. (7th ed., ch. 9, Fig. 9.21) and Hoerner (1965, ch. 3) for the dimensionless subcritical circular-cylinder drag coefficient `C_D = 1`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The sway belongs to the call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

Numbers without a meaning are told as errors, and what is assumed as warnings: a drag that nobody states (`measureBeam.ts:69-74`), and the reading of a custom field as a steady load at every second, with the swings a second up to which it holds (`prepareBeamSway.ts:119-128`). A beam without a mode of its own follows every load at once, so nothing is assumed of it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/wind/prepareBeamSway.test.ts` bends cylinders and tapers in steady, axial, sheared, gusty and custom fields and in water, rescales length, time and mass together, and checks each finding, whether it is an error or a warning.

- satisfied: true
