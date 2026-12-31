import { workspaceModules } from "@automovie/config/workspace-modules";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";

import { websiteImportViolations } from "./importViolations";

test("the website imports only package entry points", (): void => {
  const root: string = path.resolve(__dirname, "../../..");
  const published: ReadonlySet<string> = new Set(
    ["website", "config"].flatMap((member: string): string[] =>
      workspaceModules(path.join(root, member)).map(({ specifier }): string => specifier),
    ),
  );
  assert.deepEqual(
    websiteImportViolations(path.join(root, "website"), path.join(root, "packages"), published),
    [],
  );
});

test("reports an unpublished package subpath and a relative reach into package sources", (): void => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-website-imports-"));
  try {
    const website: string = path.join(root, "website");
    const packages: string = path.join(root, "packages");
    fs.mkdirSync(path.join(website, "src"), { recursive: true });
    fs.mkdirSync(path.join(packages, "demo", "src"), { recursive: true });
    fs.writeFileSync(path.join(packages, "demo", "src", "index.ts"), "export const demo = 1;\n");
    const target = "@automovie/demo";
    fs.writeFileSync(
      path.join(website, "src", "page.ts"),
      [
        `import { demo } from ${JSON.stringify(target + "/src/index")};`,
        `import { secret } from ${JSON.stringify("../../packages/demo/src/index")};`,
        `import { published } from ${JSON.stringify(target)};`,
      ].join("\n") + "\n",
    );
    const violations: string[] = websiteImportViolations(
      website,
      packages,
      new Set(["@automovie/demo"]),
    );
    assert.deepEqual(violations.sort(), [
      "website/src/page.ts: ../../packages/demo/src/index",
      "website/src/page.ts: @automovie/demo/src/index",
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
