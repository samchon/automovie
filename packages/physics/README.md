# `@automovie/physics`

Physics evaluates contact, clearance and motion of materials on compiled shapes. [Geometry](https://github.com/samchon/automovie/blob/master/packages/geometry/README.md) supplies the shapes and their static relationships. [Kinematics](https://github.com/samchon/automovie/blob/master/packages/kinematics/README.md) supplies trajectories and schedules interactions.

## Check clearance over time

Two poses can both satisfy a gap even when the parts intersect between them. `AutoMoviePhysicsClearancePreparing` prepares the bodies for repeated queries. [`AutoMoviePhysicsClearanceProof.prove`](src/services/AutoMoviePhysicsClearanceProof.ts) takes pairs, a time or joint domain, a function that places the links and bounds on their travel.

| Pair result | Meaning |
| --- | --- |
| `clear` | The gap holds within the allowed slack over the admitted poses. Check the reason if the existence of an admitted pose matters. |
| `below` | A measured pose violates the gap. Other parts of the interval may remain unresolved. |
| `undecided` | The search could not establish either conclusion within its limits. |
| `untested` | The check lacked a distance calculation or a motion bound. |

## Choose a physical calculation

- `AutoMoviePhysicsGarment` fits a sewn garment to its wearer and prepares clearance and pose queries. [Archetypes](https://github.com/samchon/automovie/blob/master/packages/archetypes/README.md) supplies the garment declaration.
- `AutoMoviePhysicsLooseFollowing` and `AutoMoviePhysicsLooseSimulation` handle loose parts. The staging specifies which parts follow a body and which require simulation.
- [`AutoMoviePhysicsFluid`](src/physics/AutoMoviePhysicsFluid.ts) validates and samples shallow-water domains. Use `sample` for one time, `replay` for repeated step queries and `surface` for a mesh of a solved state.

The [package root](src/index.ts) also exports collision, constraint, cloth and fluid operations. For a production, use the [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) to keep physical queries and staging on the same revision.
