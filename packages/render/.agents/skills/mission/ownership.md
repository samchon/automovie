# Assign a calculation

Compute only drawing data in Render. Take geometry, poses, optics, contacts, collision verdicts and schedules from `@automovie/compiler`.

If the compiler lacks a calculation, add a general solution at its owner or report the omission there.

| Responsibility | Owner |
| --- | --- |
| Geometry and poses | `@automovie/geometry`, `@automovie/kinematics` |
| Camera optics and edit timing | `@automovie/film` |
| Motion schedules | `@automovie/kinematics` |
| Compiled scene state | `@automovie/compiler` |
| Collision mechanics | `@automovie/physics`, `@automovie/compiler` |
| Interactive inspector controls, canvas mounting, transport and Web Audio | `@automovie/viewer` |
| Serving pages and managing files and processes | `@automovie/host` |

## Physical verdicts

Only `@automovie/physics` and `@automovie/compiler` judge penetration and contact acceptance in binary64 using the declared physical tolerances. Move any physical searches in Render to `@automovie/physics`.

Report display or GPU binary32 rounding and mesh excess over a solid only as drawing observations. Never use them to declare a physical error or widen a penetration allowance.
