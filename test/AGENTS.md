# Test program

`@automovie/test` runs package unit suites and repository scenarios. CI runs both across four shards. Follow the [testing guidance](../.agents/skills/development/testing.md#tests) when placing cases and choosing a runner.

## Cases

Put independently verifiable unit cases in `<Owner>.test.ts` beside their source. Keep scenarios that exercise an integration boundary under `src/features/<domain>/`. The scenario runner discovers `test_*` exports and selects them by name substring. Keep benchmarks, sweeps and coverage tools in `src/benchmarks/`, `src/sweep/` and `src/coverage/`, outside scenario discovery.

Reuse the typed fixture builders, helpers and independent oracles in `src/features/internal/`. Compare floating-point values with `nclose`, `vclose` or `qclose`.

The scenarios and maintained helpers selected in `evidence.config.ts` follow the [contracts](../.agents/skills/contracts/SKILL.md).

## Runs

Select unit suites with repository-relative paths or `--test-name-pattern` after `pnpm test:unit`. `pnpm test:types:watch` checks both suites without emitting files. Use `pnpm test:coverage --root <path>` for coverage, with `--unit <path>` and `--include <term>` for focused unit and scenario input.

Run `pnpm test` from a package to scope unit discovery to that package. Pass affected paths from the package or repository root, or select a case with `--test-name-pattern`. A package with compile-only tests reports them without running them.

`pnpm test` runs scenarios from source and supports cases that rely on their source `__dirname` or computed `require` paths. `pnpm test:esbuild` bundles selected scenarios into a per-process directory and skips type and lint checks. CI uses the bundled runner after a type check failure and keeps the failed status. Set `AUTOMOVIE_TEST_PROFILE=1` to report each scenario's CPU and garbage-collection time, its time per package and fixture, and its hottest functions.
