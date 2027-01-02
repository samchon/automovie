# Assign a calculation

| Owner | Responsibility |
| --- | --- |
| `@automovie/physics` | Requested clearance, swept shapes, placement errors and geometric witnesses |
| `@automovie/geometry` | Shared math and draws, static spatial queries, surface binding, static pattern wrapping and spatial queries |
| `@automovie/kinematics` | Rig and pose solving, scheduling, timed attachments, placement continuity and custody checks |
| `@automovie/compiler` | SDK bindings, sessions and storage across requests |

Extend static skin binding only in Geometry. Move any local implementation there first.

Return the measurement, witnesses and findings through the [public SDK consumer](../../../../compiler/.agents/skills/mission/ownership.md#missing-capabilities). Let Render report what it draws. Keep geometric acceptance in the binary64 calculation.

## Shipped source

In shipped source, import external implementations only from the public root of `@automovie/geometry` and have `@automovie/compiler` inject its contracts. Never load `src/internal/`, `three` or Node built-ins, even dynamically.
