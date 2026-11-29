# Template package

`@automovie/template` owns what a new production or workspace receives: `AutoMovieTemplateScaffold.create` returns a path-to-content map built from `scaffold/`. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Layout

| Path | Holds |
| --- | --- |
| `scaffold/instructions/` | Shipped `AGENTS.md`, `CLAUDE.md` and skills |
| `scaffold/production/` | A production's starter files |
| `scaffold/workspace/` | A workspace root's files |
| `build/prepare.ts` | Writes `generated/` from the root skills and catalog |
| `generated/` | Build output, ignored by git and published |

`scaffold/instructions/AGENTS.md` is a production's entry file, not instructions for this repository. `cli` writes the map to disk; this package has no file host.

## Changing shipped files

Edit `scaffold/` and the root skills it reuses, never `generated/`. A `$` placeholder reuses a root skill item and a standalone `## ${Continuing}` marker transcludes the root file's `## Continuing` section, as [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) defines. A root `_gitignore` ships as `.gitignore`. Each `catalog:` range comes from the root `pnpm-workspace.yaml`.

## Checks

Run `pnpm --filter @automovie/template prepare` after a scaffold or shared-skill change, then the `test_template_` cases under [validation](../../.agents/skills/development/validation.md). Verify a generated project under [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
