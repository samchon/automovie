# Test program

Put each case in `src/features/<domain>/`, the only tree `src/index.ts` discovers, as one exported `test_<domain>_<topic>_<case>` per file, so a name substring selects a package or topic.

Reuse the helpers in `src/features/internal/`, such as `nclose`, `vclose` and `qclose` for floats. Record stored fixtures with `pnpm --filter @automovie/test fixtures`, never in a case.

`pnpm test:esbuild` runs may overlap. They check no types and run no lint, so read the type-check watch and keep each case valid under `pnpm test`, which CI runs. Use `pnpm test` for a case that relies on its source file's `__dirname` or a computed `require` path.

[Testing](../.agents/skills/development/testing.md) · [Validation](../.agents/skills/development/validation.md) · [Contracts](../.agents/skills/contracts/SKILL.md)
