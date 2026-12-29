# Solver arithmetic

Apply [deterministic arithmetic](../../../../../.agents/skills/development/implementation.md#determinism) to physical laws.

Rescale lengths by a power of two before a product can overflow or underflow. Report an unrepresentable ratio instead of rounding it to zero.

## Decisions

Certify a sign only for topology, contact or admission. Otherwise use the requested tolerance.

- Round each enclosure operation outward. Certify the sign with an interval that excludes zero or by exact evaluation.
- For exact signs of sums of products, use dyadic numbers with integer significands.
- Resolve ties in declared order.

## Polynomial roots

Isolate distinct polynomial roots with a Sturm sequence. [Refine](../../../../../.agents/skills/optimization/solving.md#root-finding) only roots that can affect the result. Stop when the bound on the output error meets the requested tolerance.

## Linear systems

Decide positive definiteness from scaled Schur pivots.

Before reusing a basis, match variables and constraints by identity and check column independence in the new matrix.
