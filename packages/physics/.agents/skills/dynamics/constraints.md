# Constrained solves

Start, stop and accept a solve under [Solve and search](../../../../../.agents/skills/optimization/solving.md).

## Iterate

Factor a symmetric positive-definite normal system with Cholesky decomposition, gated on a scaled Schur pivot, before falling back to general elimination.

Express every solver setting in the units of its variables and rows. Rescaling a trust region to other units is not a unit conversion: it changes how far one step can move a lever's end. Bound a step's largest displacement by the contact window the rows can see, or a step can jump past the contact the rows guard.

Check each trial step before committing it. When an accelerated step fails, return to the last accepted state and drop the momentum. Shorten the step only when the step without momentum fails too.

## Select the rows

In a convex problem, start from the violated rows and add each row the solution newly violates. A minimizer over the selected rows also minimizes the full problem once it satisfies every row.

Restart each enlarged solve from the unprojected input. Projecting an already corrected point gives the closest point to the correction instead of to the input.

Check a row with no free coordinate directly and refuse it if violated.

Reuse an earlier solution only while its rows, bounds and metric are all unchanged. A new metric redistributes the correction even when every slack stays the same.

## Project curved constraints

Let $c(x)\le0$ be a nonlinear constraint, $W$ the inverse metric and $f$ the load this constraint applied on the previous pass. Evaluate $c$ and $g=\nabla c$ at the corrected position $x$, then replace the load:

```math
\nu=\max\left(0,\frac{c(x)+g^\mathsf{T}Wf}{g^\mathsf{T}Wg}\right),\qquad
f'=\nu g,\qquad
x'=x+Wf-Wf'.
```

Evaluating $c$ and $g$ after restoring $x+Wf$ projects every pass onto the first tangent plane and can leave the constraint violated.

Passes may visit only the constraints that already carry load. Before accepting the result, visit every constraint again, because a correction can violate a neighbour.

A stiff metric can round a step to zero while a finite load remains. Compare that load with its limit and report the stall if it exceeds the limit.
