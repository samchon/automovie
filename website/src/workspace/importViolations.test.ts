import { workspaceModules } from "@automovie/config/workspace-modules";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vitest";

import { websiteImportViolations } from "./importViolations";

function publishedEntries(root: string): Set<string> {
  return new Set(
    fs
      .readdirSync(path.join(root, "packages"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => path.join(root, "packages", entry.name, "package.json"))
      .filter((file) => fs.existsSync(file))
      .map((file) => JSON.parse(fs.readFileSync(file, "utf8")) as {
        name: string;
        private?: boolean;
        publishConfig?: { exports?: Record<string, unknown> };
      })
      .filter((manifest) => manifest.private !== true)
      .flatMap((manifest) =>
        Object.keys(manifest.publishConfig?.exports ?? {}).map((entry) =>
          entry === "." ? manifest.name : `${manifest.name}/${entry.slice(2)}`,
        ),
      ),
  );
}

function privateTooling(root: string): Set<string> {
  return new Set(
    ["website", "config"].flatMap((member: string): string[] =>
      workspaceModules(path.join(root, member)).map(({ specifier }): string => specifier),
    ),
  );
}

test("the website imports only package entry points", (): void => {
  const root: string = path.resolve(__dirname, "../../..");
  assert.deepEqual(
    websiteImportViolations(
      path.join(root, "website"),
      path.join(root, "packages"),
      publishedEntries(root),
      privateTooling(root),
    ),
    [],
  );
});

test("reports missing roots, unpublished subpaths, relative reaches and private tooling in site pages", (): void => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-website-imports-"));
  try {
    const website: string = path.join(root, "website");
    const packages: string = path.join(root, "packages");
    fs.mkdirSync(path.join(website, "src", "pages"), { recursive: true });
    fs.mkdirSync(path.join(website, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(website, "src", "workspace"), { recursive: true });
    fs.mkdirSync(path.join(packages, "demo", "src"), { recursive: true });
    fs.mkdirSync(path.join(packages, "cli", "src"), { recursive: true });
    fs.writeFileSync(path.join(packages, "demo", "src", "index.ts"), "export const demo = 1;\n");
    fs.writeFileSync(path.join(packages, "demo", "package.json"), JSON.stringify({
      name: "@automovie/demo",
      publishConfig: { exports: { ".": {}, "./sub": {} } },
    }));
    fs.writeFileSync(path.join(packages, "cli", "package.json"), JSON.stringify({
      name: "automovie",
      publishConfig: { exports: { ".": {}, "./package.json": {} } },
    }));
    const target = "@automovie/demo";
    fs.writeFileSync(
      path.join(website, "src", "pages", "page.ts"),
      [
        `import { demo } from ${JSON.stringify(target)};`,
        `import { sub } from ${JSON.stringify(target + "/sub")};`,
        `import { missing } from ${JSON.stringify("@automovie/missing")};`,
        `import { deep } from ${JSON.stringify("@automovie/missing/deep")};`,
        `import { privateValue } from ${JSON.stringify("@automovie/config/secret")};`,
        `import { rootPrivate } from ${JSON.stringify("@automovie/config")};`,
        `import { cli } from ${JSON.stringify("automovie")};`,
        `import { cliDeep } from ${JSON.stringify("automovie/src/index")};`,
        `import { secret } from ${JSON.stringify("../../../packages/demo/src/index")};`,
      ].join("\n") + "\n",
    );
    fs.writeFileSync(
      path.join(website, "scripts", "tool.ts"),
      `import { privateValue } from ${JSON.stringify("@automovie/config/secret")};\n`,
    );
    fs.writeFileSync(
      path.join(website, "src", "workspace", "helper.ts"),
      `import { privateValue } from ${JSON.stringify("@automovie/config/secret")};\n`,
    );
    const violations: string[] = websiteImportViolations(
      website,
      packages,
      new Set(["@automovie/demo", "@automovie/demo/sub", "automovie"]),
      new Set(["@automovie/config", "@automovie/config/secret"]),
    );
    assert.deepEqual(violations.sort(), [
      "website/src/pages/page.ts: ../../../packages/demo/src/index reaches package sources",
      "website/src/pages/page.ts: @automovie/config uses private tooling in site source",
      "website/src/pages/page.ts: @automovie/config/secret uses private tooling in site source",
      "website/src/pages/page.ts: @automovie/missing is not a published package entry",
      "website/src/pages/page.ts: @automovie/missing/deep is not a published package entry",
      "website/src/pages/page.ts: automovie/src/index is not a published package entry",
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
