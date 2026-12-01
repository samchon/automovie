import {
  AutoMovieTemplateScaffold,
  type IAutoMovieTemplateScaffoldProps,
} from "@automovie/template";
import { TestValidator } from "@nestia/e2e";
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

import { repositoryRoot } from "../internal/repositoryRoot";

interface IWorkspaceYaml {
  packages?: string[];
  catalogs: Record<string, Record<string, string>>;
}

interface IManifest {
  name: string;
  version?: string;
  license?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const ROOT: string = repositoryRoot();

/**
 * `AutoMovieTemplateScaffold.create` selects layers and generated files by
 * kind, names the package, and resolves every `catalog:` dependency.
 *
 * Scenarios:
 *
 * 1. Each kind names its `package.json` as requested, and every dependency
 *    resolves through the generated catalogs: `automovie` at the template's own
 *    version, every third-party package in the default catalog at the
 *    repository's range.
 * 2. Only `production` and `workspace` carry `AGENTS.md` and a
 *    `pnpm-workspace.yaml`, which lists packages only for `workspace`. Both
 *    omit source notes, preserve heading spacing, and transclude shared
 *    sections. Each kind omits the legacy Claude entry file.
 * 3. Only `production` and `workspace-production` carry `evidence.config.ts`,
 *    which names a skills root only inside a workspace.
 * 4. Rejected directory syntax throws. A name that resembles a replacement or
 *    another scaffold token is preserved in each layout's manifest.
 * 5. The project owns its configuration: the production's `vite.config.ts`
 *    imports only `vite`, no manifest carries AutoMovie's release version or a
 *    license, the workspace file names only the `automovie` and default
 *    catalogs and the build policy of the scaffold's own install-script
 *    packages, and `isInstruction` claims exactly the files a workspace member
 *    lacks besides `pnpm-workspace.yaml`, the shipped instructions.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public generator for every kind and checks the selected files, name, catalog ranges, installed guide and shared section. Leaking a citation, marker or dropping part of the section changes the expected output.
 * @evidence contracts/development/testing.md#independent-expectations Ranges come from the repository catalogs and template manifest. The expected guide is the authored Markdown with its source paragraph omitted. The three layouts differ in shared files and Evidence roots. A literal admitted name and a refused path distinguish substitution from admission.
 * @evidence contracts/development/common.md#meaningful-documentation The comment states the behavior under test and lists each scenario with the property it pins.
 */
export function test_template_create_scaffold(): void {
  const repository: IWorkspaceYaml = parse(
    fs.readFileSync(path.join(ROOT, "pnpm-workspace.yaml"), "utf8"),
  ) as IWorkspaceYaml;
  const version: string = (
    JSON.parse(
      fs.readFileSync(
        path.join(ROOT, "packages/template/package.json"),
        "utf8",
      ),
    ) as { version: string }
  ).version;
  function create(
    kind: IAutoMovieTemplateScaffoldProps["kind"],
  ): Record<string, string> {
    return AutoMovieTemplateScaffold.create({ kind, name: kind });
  }
  const production: Record<string, string> = create("production");
  const workspace: Record<string, string> = create("workspace");
  const member: Record<string, string> = create("workspace-production");
  const catalogs: IWorkspaceYaml["catalogs"] = (
    parse(production["pnpm-workspace.yaml"]!) as IWorkspaceYaml
  ).catalogs;

  // 1. Name and catalog resolution.
  for (const [kind, files] of [
    ["production", production],
    ["workspace", workspace],
    ["workspace-production", member],
  ] as const) {
    const manifest: IManifest = JSON.parse(files["package.json"]!) as IManifest;
    TestValidator.equals(`${kind} name`, manifest.name, kind);
    for (const [dependency, specifier] of Object.entries({
      ...manifest.dependencies,
      ...manifest.devDependencies,
    })) {
      const catalog: string =
        specifier.replace(/^catalog:/u, "") || "default";
      TestValidator.equals(
        `${kind} ${dependency}`,
        catalogs[catalog]?.[dependency],
        catalog === "automovie"
          ? `^${version}`
          : Object.values(repository.catalogs)
              .map(
                (entries: Record<string, string>): string | undefined =>
                  entries[dependency],
              )
              .find((range: string | undefined): boolean => range !== undefined),
      );
    }
  }

  // 2. Instructions and the workspace file.
  TestValidator.equals(
    "instructions",
    [production, workspace, member].map(
      (files: Record<string, string>): boolean => "AGENTS.md" in files,
    ),
    [true, true, false],
  );
  TestValidator.predicate(
    "all scaffold variants omit the legacy instruction entry",
    [production, workspace, member].every((files) => !("CLAUDE.md" in files)),
  );
  TestValidator.equals(
    "packages",
    [production, workspace].map(
      (files: Record<string, string>): string[] | undefined =>
        (parse(files["pnpm-workspace.yaml"]!) as IWorkspaceYaml).packages,
    ),
    [undefined, ["movies/shorts/*", "movies/series/*", "packages/*"]],
  );
  TestValidator.equals(
    "workspace production has no workspace file",
    "pnpm-workspace.yaml" in member,
    false,
  );

  for (const guide of [
    ".agents/skills/story/layers/notation.md",
    ".agents/skills/evidence/configuration.md",
    ".agents/skills/motion/compose/scene-recipes.md",
    ".agents/skills/motion/catalog-cases.md",
    ".agents/skills/motion/performance.md",
    ".agents/skills/production/director.md",
    ".agents/skills/production/checks.md",
    ".agents/skills/production/workflow.md",
    ".agents/skills/review/delivery-review.md",
    ".agents/skills/contracts/development/composition.md",
  ]) {
    const manuscript: string = fs.readFileSync(
      path.join(ROOT, "packages/template/scaffold/instructions", guide),
      "utf8",
    );
    const installed: string = manuscript
      .replaceAll("\r\n", "\n")
      .split("\n\n")
      .filter(
        (paragraph: string): boolean =>
          !paragraph.startsWith("<!-- @reference "),
      )
      .join("\n\n");
    TestValidator.equals(
      `production guide ${guide}`,
      production[guide],
      installed,
    );
    TestValidator.equals(
      `workspace guide ${guide}`,
      workspace[guide],
      installed,
    );
    TestValidator.equals(
      `workspace member guide ${guide}`,
      guide in member,
      false,
    );
  }

  const continuationPath: string = ".agents/skills/multi-agent/SKILL.md";
  const rootSkill: string = fs
    .readFileSync(path.join(ROOT, continuationPath), "utf8")
    .replaceAll("\r\n", "\n");
  const continuationStart: number = rootSkill.indexOf("\n## Continuing\n");
  if (continuationStart < 0)
    throw new Error("root multi-agent skill lacks its Continuing section");
  const continuation: string = rootSkill.slice(continuationStart + 1);
  for (const files of [production, workspace]) {
    const installed: string = files[continuationPath]!;
    const installedStart: number = installed.indexOf("\n## Continuing\n");
    if (installedStart < 0)
      throw new Error(
        "installed multi-agent skill lacks its Continuing section",
      );
    TestValidator.equals(
      "transcluded continuation section",
      installed.slice(installedStart + 1),
      continuation,
    );
    TestValidator.equals(
      "continuation marker is expanded",
      installed.includes("## $" + "{Continuing}"),
      false,
    );
  }

  // 3. Evidence configuration.
  TestValidator.equals(
    "evidence skills root",
    [production, workspace, member].map(
      (files: Record<string, string>): string | null | undefined =>
        files["evidence.config.ts"] === undefined
          ? undefined
          : (/skills: "([^"]+)"/u.exec(files["evidence.config.ts"])?.[1] ??
            null),
    ),
    [null, undefined, "../../../.agents/skills"],
  );

  // 4. The name rule.
  TestValidator.error("refused name", () =>
    AutoMovieTemplateScaffold.create({ kind: "production", name: "a/b" }),
  );
  for (const kind of [
    "production",
    "workspace",
    "workspace-production",
  ] as const) {
    const name: string = "$&-{{skills}}";
    const files: Record<string, string> = AutoMovieTemplateScaffold.create({
      kind,
      name: ` ${name} `,
    });
    TestValidator.equals(
      `${kind} keeps admitted literal name`,
      (JSON.parse(files["package.json"]!) as IManifest).name,
      name,
    );
    if (kind === "workspace-production")
      TestValidator.predicate("member still uses shared skills", () =>
        files["evidence.config.ts"]!.includes(
          'skills: "../../../.agents/skills"',
        ),
      );
  }

  // 5. Project-owned configuration and AutoMovie-owned instructions.
  TestValidator.equals(
    "vite.config.ts imports only vite",
    [...production["vite.config.ts"]!.matchAll(/from "([^"]+)"/gu)].map(
      (match: RegExpMatchArray): string => match[1]!,
    ),
    ["vite"],
  );
  TestValidator.equals(
    "no release version or license",
    [production, workspace, member].map(
      (files: Record<string, string>): [unknown, unknown] => {
        const manifest: IManifest = JSON.parse(
          files["package.json"]!,
        ) as IManifest;
        return [manifest.version, manifest.license];
      },
    ),
    [
      [undefined, undefined],
      [undefined, undefined],
      [undefined, undefined],
    ],
  );
  const settings: IWorkspaceYaml & { allowBuilds: Record<string, boolean> } =
    parse(production["pnpm-workspace.yaml"]!) as IWorkspaceYaml & {
      allowBuilds: Record<string, boolean>;
    };
  TestValidator.equals(
    "catalog names",
    Object.keys(settings.catalogs),
    ["automovie", "default"],
  );
  // esbuild and ffmpeg-static are the scaffold's only packages with install
  // scripts; the repository's policy for its own tools stays out.
  TestValidator.equals("build policy", settings.allowBuilds, {
    esbuild: true,
    "ffmpeg-static": true,
  });
  for (const [kind, files] of [
    ["production", production],
    ["workspace", workspace],
  ] as const)
    TestValidator.equals(
      `${kind} instructions are the files a member lacks`,
      // Both sides keep the map's own key order.
      Object.keys(files).filter((relative: string): boolean =>
        AutoMovieTemplateScaffold.isInstruction(relative),
      ),
      Object.keys(files).filter(
        (relative: string): boolean =>
          !(relative in member) && relative !== "pnpm-workspace.yaml",
      ),
    );
}
