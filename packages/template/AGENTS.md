# Template

`@automovie/template` holds what a new production receives; `AutoMovieTemplateScaffold.create` returns the file map the CLI writes. Installing it belongs to `cli`, and checking production claims to `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Shipped files

Edit the shipped `AGENTS.md` and skills, written for production agents, in `scaffold/instructions/`. Edit starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/` and the root skills and catalog, so edit those sources, never `generated/`.

Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders and `## ${Continuing}`. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Write dependencies as `catalog:` references; the installer takes their ranges from `pnpm-workspace.yaml`.

## What a production owns

The scaffold writes each production file once. AutoMovie's own files in a production are only `AGENTS.md` and `.agents/**`. Ship configuration files as plain tool configs that import nothing from AutoMovie, and ship no machinery or repository internals. [What a production owns](../../.agents/skills/project/SKILL.md#what-a-production-owns)

## Verify

Run `pnpm --filter @automovie/template prepare` after a scaffold or shared-skill change. Select `test_template_` cases under [validation](../../.agents/skills/development/validation.md#tests) and verify [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
