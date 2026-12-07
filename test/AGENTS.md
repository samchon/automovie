# Test program

`@automovie/test` owns cross-package integration checks (`src/integration/`), benchmarks, sweeps, coverage tooling, legacy `test_*` scenario retirement (`#4847`) and the no-emit test type-check program. Package unit suites and their fixtures belong to each owning package, never here. [Testing](../.agents/skills/development/testing/SKILL.md)

## Ownership

Each package owns and runs its own unit suites directly with `pnpm test` using `config/vitest.config.ts`, or repo-wide with `pnpm test:unit`. Put package-specific unit fixtures in the owning package's `src/internal/test/`, never in `test/`.

Import `describe`, `it` and `test` directly from `vitest`, `assert` directly from `node:assert/strict` (never through a wrapper in `test/`, `TestValidator` or Chai), and shared pure helpers (`nclose`, `vclose`, `qclose`, `throwsError`) from `@automovie/config`.

## Layout

Put cross-package integration checks in `src/integration/<workflow>/<behavior>.test.ts` with host-specific fixtures beside them. Each workspace package owns its own `vitest.config.ts` (re-exporting `config/vitest.config.ts`) and runs `pnpm test` (`vitest run`) directly; root `pnpm test:unit` runs `pnpm -r test` across `config`, `packages/*`, `gallery` and `test` (excluding `website/`, where `pnpm --filter @automovie/website test` runs it directly).

`src/discoverScenarioInventory.ts` discovers remaining legacy `test_*` scenarios under `packages/*/src/` and `test/src/integration/` while legacy scenario files are retired under `#4847`. CI `test-run.yml` runs only `pnpm test:unit`.

`src/features/typeCoverage.ts` imports every workspace package entry so `pnpm test:types:watch` reaches sources no test imports. Add each new workspace package there.

Keep benchmarks in `src/benchmarks/` (run locally), sweeps in `src/sweep/` and coverage tooling in `src/coverage/`, outside test discovery.

## Runners

Run `pnpm test` (`pnpm test <path>` or `pnpm test -t <name>`) from this folder to run `@automovie/test`'s own unit suites and integration checks with Vitest. `esbuild.config.mts` bundles selected legacy scenarios into `bin/<pid>/` (removed on exit) without type or lint checks. Use `pnpm test:coverage --root <path>` for coverage, with `--unit <path>` and `--include <term>` for focused input. [Running](../.agents/skills/development/testing/running.md)
