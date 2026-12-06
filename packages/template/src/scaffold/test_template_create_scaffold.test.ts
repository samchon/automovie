import {
  AutoMovieTemplateScaffold,
  type IAutoMovieTemplateScaffoldProps,
} from "@automovie/template";
import { TestValidator } from "@nestia/e2e";
import fs from "node:fs";
import path from "node:path";

import { repositoryRoot } from "../../../../tooling/test-runner/src/support/evidence/repositoryRoot";

/**
 * Scaffold generation selects the installation's layers and expands its name
 * and skill links.
 *
 * Scenarios:
 *
 * 1. All three layouts trim the supplied name and keep replacement-like text
 *    literal. A name containing a path separator refuses.
 * 2. Standalone productions and workspace roots receive local instructions
 *    with source notes removed. A workspace member inherits its instructions
 *    and catalogs from the root.
 * 3. A production's Evidence setup and workflow link point to the skills at
 *    its own root or the enclosing workspace.
 * 4. The installer recognizes both the instruction entry point and a skill
 *    page as AutoMovie-owned files, and treats project configuration as owned by
 *    the project.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public generator for all three layouts, then reads the rendered name, instruction text and skill references. Also calls the installer's ownership predicate on representative output paths.
 * @evidence contracts/development/testing.md#independent-expectations Expects the supplied name to lose only its padding. Removes the authored note as a Markdown paragraph to check that the surrounding text and spacing survive. The member at movies/shorts/<name> is three levels below the workspace skills.
 * @evidence contracts/development/common.md#meaningful-documentation Names literal substitution, layout selection, source note removal and instruction ownership.
 */
export function test_template_create_scaffold(): void {
  const name: string = "$&-{{skills}}";
  function create(
    kind: IAutoMovieTemplateScaffoldProps["kind"],
  ): ScaffoldFiles {
    return AutoMovieTemplateScaffold.create({ kind, name: ` ${name} ` });
  }

  const production: ScaffoldFiles = create("production");
  const workspace: ScaffoldFiles = create("workspace");
  const member: ScaffoldFiles = create("workspace-production");
  for (const [kind, files] of [
    ["production", production],
    ["workspace", workspace],
    ["workspace-production", member],
  ] as const) {
    const manifest: { name: string } = JSON.parse(files["package.json"]!);
    TestValidator.equals(`${kind} keeps the literal name`, manifest.name, name);
  }
  TestValidator.error("a name containing a path separator refuses", () =>
    AutoMovieTemplateScaffold.create({ kind: "production", name: "a/b" }),
  );

  const guide: string = ".agents/skills/story/layers/notation.md";
  const manuscript: string = fs
    .readFileSync(
      path.join(
        repositoryRoot(),
        "packages/template/scaffold/instructions",
        guide,
      ),
      "utf8",
    )
    .replaceAll("\r\n", "\n");
  const installed: string = manuscript
    .split("\n\n")
    .filter(
      (paragraph: string): boolean => !paragraph.startsWith("<!-- @reference "),
    )
    .join("\n\n");
  TestValidator.predicate(
    "the source guide has a note to remove",
    installed !== manuscript,
  );
  for (const [kind, files] of [
    ["production", production],
    ["workspace", workspace],
  ] as const) {
    TestValidator.predicate(
      `${kind} receives instructions`,
      "AGENTS.md" in files,
    );
    TestValidator.predicate(
      `${kind} receives catalogs`,
      "pnpm-workspace.yaml" in files,
    );
    TestValidator.equals(
      `${kind} guide without its source note`,
      files[guide],
      installed,
    );
  }
  TestValidator.equals(
    "workspace member inherits instructions and catalogs",
    [member["AGENTS.md"], member[guide], member["pnpm-workspace.yaml"]],
    [undefined, undefined, undefined],
  );

  TestValidator.equals(
    "evidence skills root",
    [production, workspace, member].map(
      (files: ScaffoldFiles): string | null | undefined =>
        files["evidence.config.ts"] === undefined
          ? undefined
          : (/skills: "([^"]+)"/u.exec(files["evidence.config.ts"])?.[1] ??
            null),
    ),
    [null, undefined, "../../../.agents/skills"],
  );
  for (const [files, skills] of [
    [production, ".agents/skills"],
    [member, "../../../.agents/skills"],
  ] as const)
    TestValidator.predicate(
      `the workflow link uses ${skills}`,
      files["README.md"]!.includes(`(${skills}/production/workflow.md)`),
    );

  TestValidator.equals(
    "installer instruction ownership",
    ["AGENTS.md", guide, "README.md", "pnpm-workspace.yaml"].map(
      AutoMovieTemplateScaffold.isInstruction,
    ),
    [true, true, false, false],
  );
}

type ScaffoldFiles = Partial<Record<string, string>>;
