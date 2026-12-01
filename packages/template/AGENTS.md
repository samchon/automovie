# Template

`@automovie/template` holds what a new production receives; `AutoMovieTemplateScaffold.create` returns the file map the CLI writes. Installing it belongs to `cli`, and checking production claims to `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Shipped files

Edit the shipped `AGENTS.md` and skills in `scaffold/instructions/`, written for production agents, and starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/` and the root skills and catalog, so edit those sources, never `generated/`.

Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders and `## ${Continuing}`. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Write dependencies as `catalog:` references; the installer takes their ranges from `pnpm-workspace.yaml`.

## Verify

Run `pnpm --filter @automovie/template prepare` after a scaffold or shared-skill change. Select `test_template_` cases under [validation](../../.agents/skills/development/validation.md#tests) and verify [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
