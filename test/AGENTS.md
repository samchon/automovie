# Test program

`@automovie/test` owns the unit, integration, scenario, coverage and benchmark runners, cross-package test support and the no-emit type-check program. Unit suites for package code belong beside their source in each owning package. [Testing](../.agents/skills/development/testing/SKILL.md)

## Layout

`unit.config.mts` discovers `*.test.{ts,tsx}` across `config/src/`, `gallery/src/`, `packages/*/src/` and `test/src/` (including `src/integration/`), excluding `test_*.test.*` and compile-only `*.types.test.*`. It discovers `website/src/` only under `--package`.

`src/discoverScenarioInventory.ts` discovers remaining legacy `test_*` scenarios under `packages/*/src/` and `test/src/integration/` while legacy scenario files are retired under `#4847`. CI `test-run.yml` runs only `pnpm test:unit`.

`src/features/typeCoverage.ts` imports every workspace package entry so `pnpm test:types:watch` reaches sources no test imports. Add each new workspace package there.

Keep benchmarks in `src/benchmarks/` (run locally), sweeps in `src/sweep/` and coverage tooling in `src/coverage/`, outside test discovery.

Keep shared fixtures in `src/support/`, browser-safe unit runner exports in `src/support/unit.ts`, and floating-point comparators `nclose`, `vclose` and `qclose` in `src/support/numeric/`. Maintained helpers selected in `evidence.config.ts` follow [contracts](../.agents/skills/contracts/SKILL.md).

## Runners

`esbuild.config.mts` bundles selected legacy scenarios into `bin/<pid>/` (removed on exit) without type or lint checks. Use `pnpm test:coverage --root <path>` for coverage, with `--unit <path>` and `--include <term>` for focused input. Run `pnpm test` from this folder for `@automovie/test`'s own unit suites. [Running](../.agents/skills/development/testing/running.md)
