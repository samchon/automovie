# src/services/AutoMoviePhysicsRollingResistance.ts#AutoMoviePhysicsRollingResistance.leverArm

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/rolling-resistance/rollingLeverArm.ts` and `src/internal/findings/measureProperty.ts` read the caller's dimensionless resistance coefficient and radius in metres. The caller supplies the shape measurement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Beer, Johnston, Mazurek, Cornwell and Self, *Vector Mechanics for Engineers, Statics*, 11th ed., Ch. 8, give the contact force offset. The moment of the resisting force at radius R equals the normal force times this offset. The ratio of the forces is the coefficient, so multiplying it by R gives a length that scales with R alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

The product depends only on the two inputs. Each call collects its findings locally in coefficient then radius order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`rollingLeverArm` multiplies once after checking both measurements. Zero resistance gives zero offset. A negative coefficient, nonpositive radius or nonfinite input gives a `range` error per invalid measurement. An overflowing product or a positive product rounded to zero gives a result range error. In both cases the offset is unavailable and the caller receives null.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

In `src/services/AutoMoviePhysicsRollingResistance.test.ts`, “computes lever arm” rescales four different coefficient and radius pairs. “reports invalid rolling measurements” checks zero resistance, individually and jointly invalid measurements, overflow and underflow. It verifies the error order, values, severity and null result. The compiler's `modelMaterials.test.ts` checks that the caller locates the error at `outcome.rolling` once and preserves a valid zero.

- satisfied: true
