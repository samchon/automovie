# Test program

`@automovie/test` is the repository's test program. `src/index.ts` discovers every exported `test_*` function under `src/features/` and runs the selection; CI runs it whole through `pnpm test`. [Testing](../.agents/skills/development/testing.md) owns how a case is written and [validation](../.agents/skills/development/validation.md) owns how runs are chosen.

## Layout

| Path | Holds |
| --- | --- |
| `src/features/<domain>/` | Cases, one exported `test_<name>` per file |
| `src/features/internal/` | Shared helpers, oracles and stored fixtures |
| `src/fixtures/recordTestFixtures.ts` | Records the stored Human bodies |
| `src/benchmarks/`, `sweep/`, `coverage/` | On-demand tools, never cases |

A domain folder is named for the package or topic under test, such as `engine/<topic>`, `motions/<family>` or `render`. Name the file and its function `test_<domain>_<topic>_<case>`, so a substring selects a package or topic.

## Rules

- Export one `test_<name>` returning `void`, or `Promise<void>` when async.
- Import packages by name through their export maps, never by relative path.
- Reuse a helper in `src/features/internal/` before writing a local one.
- A case finishes in three minutes; a slower case is reported as a failure.
- Record fixtures by `pnpm --filter @automovie/test fixtures`, not in a case.
- Build no figure or whole take in a unit test, as the [motion skill](../.agents/skills/motion/SKILL.md#checks-and-capture) says.
- Compare floats by `TestValidator.predicate` with `nclose`, `vclose`, `qclose`.

Each case answers the testing checklist in its JSDoc under [contracts](../.agents/skills/contracts/SKILL.md). `evidence.config.ts` also selects the maintained motion helpers it lists, which answer the declaration checklists.

## Commands

| Command, from the root | Runs |
| --- | --- |
| `pnpm test --include <names...>` | The selection, compiled from source |
| `pnpm test:esbuild --include <names...>` | The selection, bundled, untyped |
| `pnpm test:types:watch` | The no-emit type check of the whole program |
| `pnpm test:coverage` | The unit coverage report |

`pnpm test:types:watch` is the type-check watch that [validation](../.agents/skills/development/validation.md#type-checking) shares between agents.

`pnpm test:esbuild` builds each run in its own `test/bin/<process id>` and removes it at exit, so runs may overlap. It checks no types and runs no lint, so read the type-check watch first and keep every case valid under `pnpm test`, which CI runs. Use `pnpm test` for a case that relies on its source file's `__dirname` or a computed `require` path.
