# Test program

`@automovie/test` owns workspace host scenarios, installed SDK fixtures, benchmarks and the no-emit test program. Keep Vitest suites and their fixtures in the owning package, including [unit tests](../.agents/skills/development/testing/unit.md) that call another package in memory.

## Layout

Put [host E2E scenarios](../.agents/skills/development/testing/e2e.md) in `src/e2e/<workflow>/test_e2e_<behavior>.ts`. Export a function with the same name as the file stem.

`src/fixtures/e2e-template-sdk/` holds the SDK cases `experimental/e2e-template.ts` copies into a scaffolded production's `test/features/sdk/`, with `src/internal/people/{M_AVERAGE,IMotionHumanPerson}.ts`. They run only there, against the installed packages, so keep their relative paths to `internal/people/` unchanged.

`src/features/typeCoverage.ts` imports every workspace package entry so `pnpm test:types:watch` and `tsconfig.json` reach package sources and unit suites across the workspace. Add each new workspace package there.

Keep benchmarks in `src/benchmarks/` for local runs, outside E2E scenario discovery.

## Runners

Select host scenarios with `pnpm test --include <terms>` from this folder. See [Running](../.agents/skills/development/testing/running.md) for filters and CI jobs. Follow the [type-checking rules](../.agents/skills/development/testing/SKILL.md#type-checking) for local changes.
