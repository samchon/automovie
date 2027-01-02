# Solver arithmetic

Use Geometry's [binary64 arithmetic and scaling rules](../../../../geometry/.agents/skills/numerics/arithmetic.md) for geometric measurements.

## Decisions

Use Geometry to [certify signs](../../../../geometry/.agents/skills/numerics/signs.md) that decide topology, contact or admission. For contact, compare the measured error against its [applicable tolerance](contact.md) and certify the sign of the difference. Preserve strict and inclusive limits at equality.

## Polynomial roots

Use Geometry to [isolate and refine polynomial roots](../../../../geometry/.agents/skills/numerics/signs.md#polynomial-roots). For [first contact](../../../../../.agents/skills/optimization/solving.md#root-finding), bound the error in contact time.

## Linear systems

Use Geometry to [check positive definiteness and basis validity](../../../../geometry/.agents/skills/numerics/systems.md) for the current variables and constraints. Repeat these checks when the contact set changes.
