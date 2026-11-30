# Template

`AutoMovieTemplateScaffold.create` returns the file map the CLI writes. Edit the shipped `AGENTS.md` and skills in `scaffold/instructions/`, and starter files in `scaffold/production/` or `scaffold/workspace/`. The scaffold's instructions are for production agents.

## Change shipped files

Edit `scaffold/` or the root skills and catalog that `build/prepare.ts` uses to build the published `generated/` directory. Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders and `## ${Continuing}`. The installer writes root `_gitignore` as `.gitignore` and takes each `catalog:` range from `pnpm-workspace.yaml`.

## Verify

Run `pnpm --filter @automovie/template prepare` after scaffold or shared-skill changes. Select `test_template_` under [validation](../../.agents/skills/development/validation.md#tests) and verify [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
