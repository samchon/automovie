import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { listFiles } from "./listFiles";

describe("listFiles", (): void => {
  /** Run `body` on a fresh directory holding `files`, then remove it. */
  function withTree(
    files: readonly string[],
    body: (root: string) => void,
  ): void {
    const root: string = fs.mkdtempSync(
      path.join(os.tmpdir(), "automovie-list-files-"),
    );
    try {
      for (const file of files) {
        const full: string = path.join(root, ...file.split("/"));
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, file);
      }
      body(root);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  test("visits each directory in UTF-16 code-unit order with host separators", (): void => {
    // Code units: "B" 0x42 < "Z" 0x5A < "_" 0x5F < "a" 0x61 < "é" 0xE9.
    // A locale or case-folding order would put "_x.md" or "a.md" first.
    withTree(
      ["a.md", "é.md", "_x.md", "Z/inner.md", "Z/A/deep.md", "B.md"],
      (root: string): void => {
        assert.deepEqual(listFiles(root), [
          "B.md",
          path.join("Z", "A", "deep.md"),
          path.join("Z", "inner.md"),
          "_x.md",
          "a.md",
          "é.md",
        ]);
      },
    );
  });

  test("skips local tooling directories at any depth and compiler outputs only", (): void => {
    withTree(
      [
        "node_modules/pkg/index.md",
        "docs/node_modules/pkg/index.md",
        ".git/HEAD",
        ".cache/entry.md",
        "lib/kept.md",
        "out.js",
        "out.cjs",
        "out.mjs",
        "out.js.map",
        "out.mjs.map",
        "out.d.ts",
        "out.d.cts",
        "out.d.mts",
        "tsconfig.tsbuildinfo",
        "source.ts",
        "view.jsx",
        "notes.js.md",
        "data.json",
      ],
      (root: string): void => {
        assert.deepEqual(listFiles(root), [
          "data.json",
          path.join("lib", "kept.md"),
          "notes.js.md",
          "source.ts",
          "view.jsx",
        ]);
      },
    );
  });

  test("lists nothing reached through a link to a directory", (): void => {
    withTree(["real/page.md"], (root: string): void => {
      // A junction needs no privilege on Windows; elsewhere it is a symlink.
      fs.symlinkSync(
        path.join(root, "real"),
        path.join(root, "linked"),
        "junction",
      );
      assert.deepEqual(listFiles(root), [path.join("real", "page.md")]);
    });
  });
});
