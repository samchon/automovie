# Test program

`@automovie/test` is the repository's test program: `src/index.ts` discovers every exported `test_*` function under `src/features/` and runs the selection, and CI runs it whole through `pnpm test`. How a case is written and how runs are chosen belong to [testing](../.agents/skills/development/testing.md#tests).

## Cases

Put each case in `src/features/<domain>/`, a folder named for the package or topic under test. Export it as one `test_<domain>_<topic>_<case>` returning `void` or `Promise<void>`, so a name substring selects a package or topic. Keep benchmarks, sweeps and coverage tools in `src/benchmarks/`, `src/sweep/` and `src/coverage/`, outside discovery.

Reuse the typed fixture builders, helpers and independent oracles in `src/features/internal/`. Compare floating-point values with `nclose`, `vclose` or `qclose`.

Cases answer the testing checklist, and the motion helpers `evidence.config.ts` lists answer the declaration checklists. [Contracts](../.agents/skills/contracts/SKILL.md)

## Runs

`pnpm test` compiles the selection from source. `pnpm test:esbuild` bundles it in its own `test/bin/<process id>`, so its runs may overlap, and checks no types and runs no lint. Read the type-check watch and keep every case valid under `pnpm test`, which CI runs. When the type check fails, CI still runs the cases through `pnpm test:esbuild` and fails the job. Use `pnpm test` for a case that relies on its source file's `__dirname` or a computed `require` path. `pnpm test:coverage` reports unit coverage. With `AUTOMOVIE_TEST_PROFILE=1`, each case also prints its CPU and garbage-collection time, its time per package and fixture, and its hottest functions.
