# Test program

`@automovie/test` owns workspace host scenarios, installed SDK fixtures, benchmarks and the no-emit test program. Keep Vitest suites and their fixtures in the owning package, including [unit tests](../.agents/skills/development/testing/unit.md) that call another package in memory.

| Task | Skill |
| --- | --- |
| Prove behavior across a process, installation, browser or file boundary | [Host scenarios](.agents/skills/scenarios/SKILL.md) |
| Compare implementations by timing | [Benchmarks](.agents/skills/benchmarks/SKILL.md) |

## Layout

Follow the [workspace host layout](../.agents/skills/development/testing/e2e.md#workspace-hosts) for scenarios and fixtures.

`src/fixtures/e2e-template-sdk/` holds the SDK cases `experimental/e2e-template.ts` copies into a scaffolded production's `test/features/sdk/`, with `src/internal/people/{M_AVERAGE,IMotionHumanPerson}.ts`. They run only there, against the installed packages, so keep their relative paths to `internal/people/` unchanged.

Import each new SDK package root in [typeCoverage.ts](src/features/typeCoverage.ts). Check separate entry points against the [test program](tsconfig.json) and its imports. For example, the [host executable test](../packages/host/src/executable/run.test.ts) imports its entry directly. Keep side-effecting binaries out of the coverage module and verify them in CI.

Keep benchmarks in `src/benchmarks/` for local runs, outside E2E scenario discovery.

## Runners

Check the native export scenario in `recipients` and all other workspace scenarios and installed SDK cases in `host`. Follow the [CI instructions](../.agents/skills/development/testing/running.md#ci), [native probe limits](../.agents/skills/development/convention.md#tooling) and [local type-checking rules](../.agents/skills/development/testing/SKILL.md#type-checking).
