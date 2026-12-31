# Assign a calculation

| Owner | Responsibility |
| --- | --- |
| `@automovie/physics` | Collision, continuous clearance, swept shapes, contact mechanics, projection of physical constraints, physical durations, settling sheets on carriers, simulating loose parts, particle and fluid dynamics, and wind and water loads |
| `@automovie/geometry` | Shared math and draws, static spatial queries, surface binding, static pattern wrapping, steady stream profiles in closed form and static support-load checks |
| `@automovie/kinematics` | Rig and pose solving, scheduling, balance over compiled motion, placement continuity and custody checks |
| `@automovie/compiler` | SDK bindings, sessions and storage across requests |

Extend static skin binding only in Geometry. Move any local implementation there first.

Return the physical result, witnesses and findings through the [public SDK consumer](../../../../compiler/.agents/skills/mission/ownership.md#missing-capabilities). Let Render report what it draws. Keep physical acceptance in the binary64 calculation.

## Shipped source

In shipped source, import external implementations only from the public root of `@automovie/geometry` and have `@automovie/compiler` inject its contracts. Never load `src/internal/`, `three` or Node built-ins, even dynamically.
