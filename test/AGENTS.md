# Test program

`@automovie/test` owns cross-package and host E2E scenarios (`src/integration/**/test_*.ts`), benchmarks (`src/benchmarks/`), and the no-emit test type-check program (`src/features/typeCoverage.ts`, `tsconfig.json`). Package unit suites and their fixtures belong to each owning package's `src/` and `src/internal/test/`, never here. [Testing](../.agents/skills/development/testing/SKILL.md)

## Layout

`@automovie/test` uses no Vitest and holds no `*.test.ts` files. Put each cross-package or host E2E scenario in `src/integration/<workflow>/test_<behavior>.ts`, exporting a `test_<behavior>` function for `@nestia/e2e` (`DynamicExecutor`) and asserting with `node:assert/strict`. Keep shared E2E fixtures under `src/internal/` or beside their workflow.

`src/fixtures/e2e-template-sdk/` holds the SDK cases `experimental/e2e-template.ts` copies into a scaffolded production's `test/features/sdk/`, with `src/internal/people/{M_AVERAGE,IMotionHumanPerson}.ts`. They run only there, against the installed packages, so keep their relative paths to `internal/people/` unchanged.

`src/features/typeCoverage.ts` imports every workspace package entry so `pnpm test:types:watch` and `tsconfig.json` reach package sources and unit suites across the workspace. Add each new workspace package there.

Keep benchmarks in `src/benchmarks/` for local runs, outside E2E scenario discovery.

## Runners

Run `pnpm test` from this folder or from the root to execute `src/index.ts` (`@nestia/e2e` `DynamicExecutor`) over `src/integration/**/test_*.ts`. Pass `--include <terms>` or `--exclude <terms>` to filter scenario names. Run `pnpm build` (`ttsc --noEmit`) or root `pnpm test:types:watch` to type-check the test program. [Running](../.agents/skills/development/testing/running.md)
