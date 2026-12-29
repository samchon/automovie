# Assign a calculation

| Owner | Responsibility |
| --- | --- |
| `@automovie/physics` | Collision, continuous clearance, swept shapes, contact mechanics, constrained solves and physical durations such as flight time |
| `@automovie/physics` | Settling sheets on carriers, simulating loose parts, particle and fluid dynamics, wind and water loads |
| `@automovie/geometry` | Static spatial queries, surface binding, static pattern wrapping, steady stream profiles in closed form and static support-load checks |
| `@automovie/kinematics` | Motion compilation and scheduling |
| `@automovie/film` and `@automovie/compiler` | Placement continuity and holder custody |
| `@automovie/compiler` | Sessions and storage across requests |

Extend static skin binding only in Geometry. Move any local implementation there first.

## Shipped source

Import external implementations only from the public root of `@automovie/geometry`. Have `@automovie/compiler` inject its contracts.

Never load another package's `src/internal/`, `three` or Node built-ins, even dynamically.
