# Template

`@automovie/template` holds what a new production receives; `AutoMovieTemplateScaffold.create` returns the file map the CLI writes. Installing it belongs to `cli`, and checking production claims to `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Shipped files

Edit the shipped `AGENTS.md` and skills, written for production agents, in `scaffold/instructions/`. Edit starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/` and the root skills and catalog, so edit those sources, never `generated/`.

Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders and `## ${Continuing}`. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Write dependencies as `catalog:` references; the installer takes their ranges from `pnpm-workspace.yaml`.

## What a production owns

A production owns every file the scaffold writes, except AutoMovie's shipped agent instructions: `AGENTS.md` and `.agents/**`. Write each production file once. No AutoMovie command overwrites, regenerates or merges into it. An AutoMovie update bumps package versions, refreshes the shipped instructions and adds missing catalog entries.

Ship every behavior a production needs from its owner package, as an exported function, plugin, preset or CLI command. That covers bundling setup, checks, the test runner and the capture and render hosts. Keep a production's configuration files to standard tool configs, such as `defineConfig`, `extends` or a preset call. They hold the user's preferences in plain sight and compose AutoMovie's setup through one import.

Ship no machinery, tests of AutoMovie's own code or unused fixtures. Ship nothing that reveals this repository: no release version, license, private catalog name or build policy for a package the production does not use.

## Verify

Run `pnpm --filter @automovie/template prepare` after a scaffold or shared-skill change. Select `test_template_` cases under [validation](../../.agents/skills/development/validation.md#tests) and verify [scaffold distribution](../../.agents/skills/development/validation.md#scaffold-distribution).
