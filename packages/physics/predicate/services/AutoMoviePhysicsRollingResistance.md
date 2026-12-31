# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.traction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns the reaction that makes a centred rotor roll on a plane that stands still. [rollingTraction](../../src/internal/rolling-resistance/rollingTraction.ts) takes `mass`, `inertia`, `radius`, `force` and `moment` from the caller, eliminates the common acceleration from `m a = F + T` and `I a / r = M - T r`, and returns `T` in newtons.

The axis and the loads over time are inputs, which [rollingPass](../../../kinematics/src/internal/mass-leading/rollingPass.ts) in Kinematics supplies. It passes on each error and judges whether friction can sustain the reaction. A pushed ball and a driven drum use the same two equations, and no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. Each call evaluates one reaction and nothing beside it.
- Physical response: Reviewed and applied. The elimination solves both equations in closed form, so no simulation starts.
- Coupling: Reviewed and applied. One rotor and one fixed plane share one unknown reaction. A group is one equation wide.
- Collision pruning: Reviewed and inapplicable. The caller already knows the touch, and no pair is examined.
- Continuous clearance: Reviewed and inapplicable. The law holds at one instant and excludes nothing over time.
- Contact and convergence: Reviewed and applied. There are zero rounds. The result satisfies both equations apart from the rounding of its few operations. An input or a result that no number holds gives a `range` error instead of a reaction.
- Approximation: Reviewed and inapplicable. Nothing is fitted here.
- Total cost: Reviewed and applied. One call takes five divisions, three products and a few sums, whatever the duration. A simulation of the same roll needs at least one force reading for each step, so it exceeds that bound from its first few steps on. Only the error path builds a finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

All inputs are numbers, so there is nothing to prepare. The function holds no state and no cache, and an undone edit gives the first answer and the same finding again. `rollingPass` reads mass and inertia once and cuts the time at the knots of the loads before it asks. No other function in Physics derives this reaction.

`rolling traction balances linear and angular acceleration under a push or a torque` in `src/services/AutoMoviePhysicsRollingResistance.test.ts` repeats the first request after others. It has not run on this source.

- satisfied: true

# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.leverArm

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns how far ahead of the touch the normal push of a rolling body lies. [rollingLeverArm](../../src/internal/rolling-resistance/rollingLeverArm.ts) multiplies the caller's `coefficient` by its `radius` and returns metres.

A wheel, a ball and a cylinder use the same product, and no branch names one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. One product is formed.
- Physical response: Reviewed and inapplicable. A property of a contact is read and nothing moves.
- Coupling: Reviewed and inapplicable. One body and one number are involved.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. The property has no time.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. The product is exact apart from one rounding. An overflow, or a product that vanishes for a coefficient above 0, goes to `measureProperty` and is told. A coefficient of 0 gives an arm of 0.
- Total cost: Reviewed and applied. A valid request takes one product and five comparisons at most and builds only its result. The tuples and the closure for `measureProperty` are built only on the error path, while a control that always goes through it builds them for each request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One product needs no preparation. There is no state or cache, so an undone edit gives the first arm and the same ordered findings again. [modelMaterials](../../../kinematics/src/internal/rig-making/modelMaterials.ts) in Kinematics passes the findings on and stores the arm as `rolling` of the materials. [rollBall](../../src/internal/free-flight/rollBall.ts) reads that number and does not derive it a second time.

`recalculates a wheel after each edit and restores the lever and ordered findings` in `src/services/AutoMoviePhysicsRollingResistance.test.ts` compares edits, errors and an undo with fresh requests. It has not run on this source.

- satisfied: true
