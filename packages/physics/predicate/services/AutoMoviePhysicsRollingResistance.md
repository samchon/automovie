# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.traction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare the transition between rolling and slip, checking the effective mass and velocity change through the flight consumer.

The caller supplies the centred rotor's mass, inertia, radius, force and torque on a stationary plane. `rollingTraction` eliminates the common acceleration from the linear and angular equations to obtain the signed tangential reaction in newtons. Kinematics supplies the axis and load history and judges whether friction can sustain this reaction. A centre push on a ball and a driving torque on a drum require opposite reactions. `AutoMoviePhysicsRollingResistance.test.ts` checks both directions and combined loads. All four service tests passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. `weighPhase` requests a rolling reaction only for a mass-led phase with a rolling layer. An authored way leads its own root.
- Physical response: Reviewed and applied. One scalar elimination replaces simulation. In an earlier check, the pushed and cut cases in `AutoMovieMotionContact.test.ts` passed, with 0.2 m/s² and 2 rad/s² under a push of 0.56 N.
- Coupling: Reviewed and applied. One centred rotor and one fixed plane share a tangential reaction. A jointed axle has its own strength and inertia in `readContactPass`.
- Collision pruning: Reviewed and inapplicable. The caller has already identified the contact. No candidate search runs here.
- Continuous clearance: Reviewed and inapplicable. The scalar law makes no exclusion over time.
- Contact and convergence: Reviewed and applied. The two equations give one reaction directly with zero solver iterations. The service tests substitute it back into both equations at three length, mass and time scales.
- Approximation: Reviewed and inapplicable to this operation. No curve fit enters the instantaneous reaction. Invalid inputs give a range finding.
- Total cost: Reviewed and applied. One direct evaluation uses five scalar inputs, two divisions for the equivalent mass, two ratios and one division of torque by radius, with no simulation state. The per-call work is independent of the duration.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All inputs are scalar. No prepared structure or cache survives the call. The test repeats the original push after scaled loads and five invalid inputs and recovers the original result and findings. `rollingPass` takes the existing momentum columns from the sweep and prepares the reaction before playback.

- satisfied: false

# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.leverArm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check a zero coefficient and extreme radius products. Compare the resulting arm and resisting torque in a level roll at the same accuracy.

Requested result: forward normal-reaction lever arm `coefficient * radius` in metres for rolling-resistance moment `M_rr = leverArm * N`, together with range findings in `IAutoMovieStagingResult<number>`, owned by Physics (`AutoMoviePhysicsRollingResistance.leverArm` delegating to `src/internal/rolling-resistance/rollingLeverArm.ts`).

The formula depends solely on `coefficient` and `radius`, accepts zero rolling resistance cleanly, and serves any rolling wheel, ball, or cylinder caller without subject-specific branches, static geometry queries, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsRollingResistance.test.ts` passed (`3/3`, covering positive edits, overflow/underflow, zero coefficient, invalid inputs, and `8/16` getter counts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Computes only `coefficient * radius` after checking `coefficient >= 0` and `radius > 0`, taking the direct fast path on valid representable inputs without allocating `measureProperty` tuples.
- Physical response: Reviewed and inapplicable. Closed-form contact-offset property with zero simulation starts.
- Coupling: Reviewed and inapplicable. Single scalar property on one rolling contact with no coupled bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static contact parameter with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form multiplication with zero solver rounds.
- Approximation: Reviewed and applied. Exact Beer-Johnston rolling-resistance offset `a = C_rr * R`, rejecting overflow and underflow to zero when `coefficient > 0` via `measureProperty`.
- Total cost: Reviewed and applied in `rollingLeverArm.ts`: fast-paths valid inputs (`coefficient >= 0 && radius > 0 && (arm > 0 || arm === 0 && coefficient === 0) && arm < Infinity`) directly to `{ success: true, value: arm }` with O(1) arithmetic and zero `measureProperty` tuple/closure allocations, entering `measureProperty` only on invalid or overflowing/underflowing inputs. Verified by full `src/services/AutoMoviePhysicsRollingResistance.test.ts` (`3/3`: positive values, `Number.MIN_VALUE * 0.5` underflow, `Number.MAX_VALUE * 2` overflow, and exact `[count, count]` getter counts at `count = 8, 16`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because a single scalar multiplication requires no per-request preparation or persistent cache, and no duplicate calculations or global caches exist in `rollingLeverArm.ts`.

`AutoMoviePhysicsRollingResistance.test.ts` (`3/3`) verifies `recalculates a wheel after each edit and restores the lever and ordered findings` across positive edits, negative errors, underflow, overflow, zero, and restore against fresh `lever({ coefficient, radius })` plus `reads each wheel measurement once per positive calculation` at `8/16`.

- satisfied: false
