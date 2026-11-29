# Recovery package

`@automovie/recovery` owns reference-mesh reconstruction: observing registered triangles, fitting curves and charts, saving the curve artifact and reconstructing a model from it. It keeps the recovery algorithms, policy and workflows. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Recovery inputs, results and artifact contracts | `interface` |
| Shared math, curve evaluation and surface generation | `engine` |
| Displaying a recovered model | `viewer` |
| Publishing files and dispatching commands | The production's recovery tool |

A mathematical operation another package can use, such as a conic or surface evaluator, belongs in `engine`; recovery calls it.

## Public surface

`AutoMovieRecoveryObservation.prepareInput` takes indexed triangles in millimetres, `observeMesh` returns the curve artifact, and `AutoMovieRecoveryReconstruction.reconstructModel` returns a model in metres. A successful result has `type` `complete` or `partial`, and a partial one carries diagnostics for its unresolved domains. Add an operation to the topic owner in `src/<topic>/` and keep its solver under `internal/`.

## Invariants

- Runtime dependencies are `@automovie/engine` and `@automovie/interface` only.
- Nothing under `src/` imports `node:` or `three`.
- Input lengths are millimetres and reconstructed models are metres.
- An unresolved domain is reported in the diagnostics of a `partial` result.

Recovering from generated views needs independent evidence of calibration first, as the [product contract](../../.agents/skills/project/SKILL.md#representations) says. [Mesh recovery](../../.agents/skills/3d-modeling/crafting/recovery.md) owns when and how to recover.

## Checks

Tests live in `test/src/features/recovery/<topic>/` and are named `test_recovery_<case>`; select a topic by substring, such as `pnpm test:esbuild --include test_recovery_curves`, under [validation](../../.agents/skills/development/validation.md).
