# Test program

`@automovie/test` owns workspace host scenarios, installed SDK fixtures, benchmarks and the no-emit test program. Keep Vitest suites and their fixtures in the owning package, including [unit tests](../.agents/skills/development/testing/unit.md) that call another package in memory.

| Task | Skill |
| --- | --- |
| Prove behavior across a process, installation, browser or file boundary | [Host scenarios](.agents/skills/scenarios/SKILL.md) |
| Write a benchmark or match its trials | [Benchmarks](.agents/skills/benchmarks/SKILL.md) |

## Layout

Put a workspace host scenario in `src/e2e/<workflow>/test_e2e_<behavior>.ts` and export a function named after the file stem for `@nestia/e2e`'s `DynamicExecutor`. Assert with `node:assert/strict`. Keep its host fixtures beside the scenario or under `src/internal/`.

Put a case that needs installation or published exports in `src/fixtures/e2e-template-sdk/test_sdk_<behavior>.ts`. The [template runner](../experimental/e2e-template.ts) copies these cases into a scaffolded production's `test/features/sdk/`, with `src/internal/people/{M_AVERAGE,IMotionHumanPerson}.ts`, and runs them against the installed packages. Keep their relative paths to `internal/people/` unchanged and keep workspace-only helpers out of them. Before a case imports another file outside that folder, add the file to `copySdkCases` in the runner.

Import each new SDK package root in [typeCoverage.ts](src/features/typeCoverage.ts). Keep side-effecting binaries out of the coverage module. Keep the `@automovie/host/executable` import in the [host export test](../packages/host/src/internal/export/exportCommand.test.ts), which brings that entry into the [test program](tsconfig.json).

`src/executable/` holds checks that Node runs directly. Git ignores the folder, so register a new check under the [commit rules](../.agents/skills/pull-request/SKILL.md#commits) and run it from a step of an existing CI job. [verifyHumanWarmWebGL2.mts](src/executable/verifyHumanWarmWebGL2.mts) has no CI step, so report it as unverified unless you ran it.

Keep benchmarks in `src/benchmarks/` for local runs, outside E2E scenario discovery.

Follow the [native probe limits](../.agents/skills/development/convention.md#tooling).

## CI selection

The [CI jobs](../.agents/skills/development/testing/running.md#ci) select scenarios by a substring of the name, so use `test_e2e_export_native` in a name only for a scenario that needs the native importers.
