import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parse } from "yaml";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createScaffold } from "./createScaffold";

describe("createScaffold", (): void => {
  /**
   * A package root whose instructions hold a source note between blank lines
   * and two shared-skill placeholders, one for a file and one for a folder;
   * whose production and workspace layers hold a `_gitignore` and a manifest
   * written with CRLF; and whose generated settings list no catalog entry.
   */
  const PACKAGE: Readonly<Record<string, string>> = {
    "package.json": `{"version":"1.2.3"}`,
    "generated/pnpm-workspace.json": `{"automovie":[],"catalogs":{},"allowBuilds":{}}`,
    "generated/skills/guide.md": "guide {{name}}\n",
    "generated/skills/motion/SKILL.md": "motion\n",
    "generated/skills/motion/sub/page.md": "page\n",
    "scaffold/instructions/AGENTS.md":
      "# {{name}}\r\n\r\n<!-- @reference source -->\r\n\r\nSee {{skills}}/guide.md.\r\n",
    "scaffold/instructions/.agents/skills/$guide.md": "",
    "scaffold/instructions/.agents/skills/$motion": "",
    "scaffold/production/_gitignore": "node_modules\n",
    "scaffold/production/README.md": "<!-- @reference kept -->\n{{skills}}\n",
    "scaffold/production/package.json": `{"name":"{{name}}"}\r\n`,
    "scaffold/workspace/_gitignore": "lib\n",
    "scaffold/workspace/package.json": `{"name":"{{name}}"}\r\n`,
  };

  /** Run `body` on a fresh copy of `PACKAGE` plus `extra`, then remove it. */
  function withPackage(
    extra: Readonly<Record<string, string>>,
    body: (root: string) => void,
  ): void {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-create-scaffold-"),
    );
    try {
      for (const [file, content] of Object.entries({ ...PACKAGE, ...extra })) {
        const full: string = path.join(root, ...file.split("/"));
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content);
      }
      body(root);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  test("assembles a production from its instructions, shared skills and production layer", (): void => {
    withPackage({}, (root: string): void => {
      const files: Record<string, string> = createScaffold(
        { kind: "production", name: " film " },
        root,
      );
      // Each directory is listed in code-unit order: ".agents" < "AGENTS.md",
      // "README.md" < "_gitignore" < "package.json".
      assert.deepEqual(Object.keys(files), [
        ".agents/skills/guide.md",
        ".agents/skills/motion/SKILL.md",
        ".agents/skills/motion/sub/page.md",
        "AGENTS.md",
        "README.md",
        ".gitignore",
        "package.json",
        "pnpm-workspace.yaml",
        "evidence.config.ts",
      ]);
      // The instruction note goes with one of its blank lines; the production
      // layer's note stays; CRLF becomes LF; the name loses its padding.
      assert.equal(files["AGENTS.md"], "# film\n\nSee .agents/skills/guide.md.\n");
      assert.equal(files[".agents/skills/guide.md"], "guide film\n");
      assert.equal(files["README.md"], "<!-- @reference kept -->\n.agents/skills\n");
      assert.equal(files[".gitignore"], "node_modules\n");
      assert.equal(files["package.json"], `{"name":"film"}\n`);
      assert.equal(parse(files["pnpm-workspace.yaml"] ?? "").packages, undefined);
      assert.doesNotMatch(files["evidence.config.ts"] ?? "", /skills:/u);
    });
  });

  test("gives a workspace member no instructions or settings, and the root's skills", (): void => {
    withPackage({}, (root: string): void => {
      // Replacement-like text in the name stays literal.
      const files: Record<string, string> = createScaffold(
        { kind: "workspace-production", name: "$&-{{skills}}" },
        root,
      );
      assert.deepEqual(Object.keys(files), [
        "README.md",
        ".gitignore",
        "package.json",
        "evidence.config.ts",
      ]);
      assert.equal(
        files["README.md"],
        "<!-- @reference kept -->\n../../../.agents/skills\n",
      );
      assert.equal(files["package.json"], `{"name":"$&-{{skills}}"}\n`);
      assert.match(
        files["evidence.config.ts"] ?? "",
        /\n {2}skills: "\.\.\/\.\.\/\.\.\/\.agents\/skills",\n/u,
      );
    });
  });

  test("assembles a workspace root from its instructions and workspace layer, without Evidence setup", (): void => {
    withPackage({}, (root: string): void => {
      const files: Record<string, string> = createScaffold(
        { kind: "workspace", name: "studio" },
        root,
      );
      assert.deepEqual(Object.keys(files), [
        ".agents/skills/guide.md",
        ".agents/skills/motion/SKILL.md",
        ".agents/skills/motion/sub/page.md",
        "AGENTS.md",
        ".gitignore",
        "package.json",
        "pnpm-workspace.yaml",
      ]);
      assert.equal(files[".gitignore"], "lib\n");
      assert.deepEqual(parse(files["pnpm-workspace.yaml"] ?? "").packages, [
        "movies/shorts/*",
        "movies/series/*",
        "packages/*",
      ]);
    });
  });

  test("refuses two layers that write the same file", (): void => {
    withPackage(
      { "scaffold/production/AGENTS.md": "production\n" },
      (root: string): void => {
        assert.throws(
          (): Record<string, string> =>
            createScaffold({ kind: "production", name: "film" }, root),
          /scaffold sources collide at "AGENTS\.md"/u,
        );
      },
    );
  });
});
