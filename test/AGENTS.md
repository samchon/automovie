# Test program

`@automovie/test` runs package unit suites and repository scenarios. Follow the [testing guidance](../.agents/skills/development/testing/SKILL.md) when placing cases and choosing a runner.

## Cases

Put independently verifiable unit cases in `<Owner>.test.ts` beside their source. Put [integration checks](../.agents/skills/development/testing/integration.md) under `src/integration/<workflow>/` as `<behavior>.test.ts`. `src/features/` holds the repository scenarios. The scenario runner discovers their `test_*` exports and selects them by name substring. Keep benchmarks, sweeps and coverage tools in `src/benchmarks/`, `src/sweep/` and `src/coverage/`, outside scenario discovery.

Keep fixtures and adapters that several packages share in `src/support/`. Compare floating-point values with `nclose`, `vclose` or `qclose` from `src/support/numeric/`.

The scenarios and maintained helpers selected in `evidence.config.ts` follow the [contracts](../.agents/skills/contracts/SKILL.md).

## Runs

Select unit suites with repository-relative paths or `--test-name-pattern` after `pnpm test:unit`. `pnpm test:types:watch` checks both suites without emitting files. `src/features/typeCoverage.ts` imports every package index so the watch also reaches package sources that no test imports. Add each new package there. Use `pnpm test:coverage --root <path>` for coverage, with `--unit <path>` and `--include <term>` for focused unit and scenario input.

Run `pnpm test` from a package to scope unit discovery to that package. Pass affected paths from the package or repository root, or select a case with `--test-name-pattern`. A package with compile-only tests reports them without running them.

`pnpm test` runs scenarios from source and supports cases that rely on their source `__dirname` or computed `require` paths. `pnpm test:esbuild` bundles selected scenarios into a per-process directory and skips type and lint checks. CI type-checks the program in `test-build.yml`, runs bundled scenarios and unit suites in `test-run.yml`, and runs motion benchmarks and CPU profiling in `test-benchmark.yml`. Set `AUTOMOVIE_TEST_PROFILE=1` to report each scenario's CPU and garbage-collection time, its time per package and fixture, and its hottest functions.
