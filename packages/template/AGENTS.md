# Template

`@automovie/template` holds what a new production receives; `AutoMovieTemplateScaffold.create` returns the file map the CLI writes. Installing it belongs to `cli`, and checking production claims to `evidence`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Shipped files

Edit the shipped `AGENTS.md` and skills, written for production agents, in `scaffold/instructions/`. Edit starter files in `scaffold/production/` or `scaffold/workspace/`. `build/prepare.ts` builds the published `generated/` from `scaffold/`, the root skills and `pnpm-workspace.yaml`, so edit those sources, never `generated/`.

Follow [scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) for `$` placeholders. Name a shipped root ignore file `_gitignore`; the installer writes it as `.gitignore`. Declare SDK dependencies with `catalog:automovie` and third-party dependencies with default `catalog:` so `build/prepare.ts` maps their ranges from `pnpm-workspace.yaml` without leaking internal catalog names.

Ship `vite.config.ts` as a plain Vite config that imports nothing from AutoMovie, and ship no machinery or repository internals. [What a production owns](../../.agents/skills/project/SKILL.md#what-a-production-owns)

## Verify

Run `pnpm --filter @automovie/template prepare` after a scaffold or shared-skill change. Run affected unit suites with `pnpm test` from this package, and run remaining legacy scaffold checks with `pnpm test:esbuild --include test_template_ test_instructions_markdown_links`. [Scaffold prompting](../../.agents/skills/scaffold-prompting/SKILL.md) · [Testing](../../.agents/skills/development/testing/running.md)
