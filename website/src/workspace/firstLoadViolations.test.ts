import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { firstLoadViolations } from "./firstLoadViolations";
import { type IChunkModules, recordChunkModules } from "./recordChunkModules";
import type { IWorkspaceBundle } from "./workspaceBundles";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BUNDLES: readonly IWorkspaceBundle[] = ["light", "heavy", "special"].map(
  (name: string): IWorkspaceBundle => ({
    specifier: `@a/${name}`,
    name: `@a/${name}`,
    folder: path.resolve("/work", name),
    source: path.resolve("/work", name, "index.ts"),
    file: `${name}.mjs`,
  }),
);

describe("the first load of a page", (): void => {
  test("classifies a shared chunk once and still applies each route's permissions", () => {
    for (const size of [8, 16]) {
      let reads = 0;
      const pages = Array.from({ length: size }, (_, i) => `/page-${i}`);
      const violations = firstLoadViolations({
        routes: Object.fromEntries(pages.map((route) => [route, ["shared.js"]])),
        modules: {
          get "shared.js"() {
            ++reads;
            return ["/site/.next-workspace/heavy.mjs", "/site/layout.ts"];
          },
        },
        bundles: BUNDLES,
        allowed: new Set(),
        routeAllowed: { "/page-0": ["@a/heavy"] },
      });
      assert.deepEqual(violations, pages.slice(1).map((route) =>
        `${route}: shared.js carries @a/heavy`));
      assert.equal(reads, 1);
    }
  });
  test("may carry only the allowed names, in a bundle or as a source", (): void => {
    const folder: string = path.resolve("/work").replaceAll("\\", "/");
    const violations = (sources: string[], route: string): string[] =>
      firstLoadViolations({
        routes: { [route]: ["page.js", "page.css"] },
        modules: { "page.js": sources },
        bundles: BUNDLES,
        allowed: new Set(["@a/light"]),
        routeAllowed: { "/special": ["@a/special"] },
      });
    const site: string[] = [`${folder}/site/page.tsx`, `${folder}/site/.next-workspace/light.mjs`];
    assert.deepEqual(violations(site, "/plain"), []);
    for (const planted of [`${folder}/site/.next-workspace/heavy.mjs`, `${folder}/heavy/index.ts`])
      assert.deepEqual(violations([...site, planted], "/plain"), ["/plain: page.js carries @a/heavy"]);
    const special: string[] = [`${folder}/site/.next-workspace/special.mjs`];
    assert.deepEqual(violations(special, "/special"), []);
    assert.equal(violations(special, "/plain").length, 1);
  });

  test("is refused when a file has no recorded sources", (): void => {
    assert.throws(() =>
      firstLoadViolations({
        routes: { "/plain": ["lost.js"] },
        modules: {},
        bundles: BUNDLES,
        allowed: new Set(),
        routeAllowed: {},
      }));
  });

  test("is recorded with the sources joined into one module", (): void => {
    const folder: string = fs.mkdtempSync(path.join(os.tmpdir(), "chunk-modules-"));
    try {
      const file: string = path.join(folder, "made", "modules.json");
      const chunk = { files: ["page.js"] };
      recordChunkModules(file).apply({
        hooks: {
          afterEmit: {
            tap: (_, listener): void => listener({
              chunks: [chunk],
              chunkGraph: {
                getChunkModulesIterable: () => [
                  { resource: "/work/a.ts" },
                  { modules: [{ resource: "\\work\\b.ts" }, { resource: "/work/node_modules/c/index.js" }] },
                  { resource: null },
                ],
              },
            }),
          },
        },
      });
      const record: IChunkModules = JSON.parse(fs.readFileSync(file, "utf8"));
      assert.deepEqual(record, { "page.js": ["/work/a.ts", "/work/b.ts"] });
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });
});
