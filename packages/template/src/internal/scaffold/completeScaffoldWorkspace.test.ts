import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { parse, YAMLParseError } from "yaml";

import { completeScaffoldWorkspace } from "./completeScaffoldWorkspace";

/** Workspace directory the fixture resolves links against. */
const DIRECTORY: string = path.resolve("workspace");
/** Catalogs the fixture completes. */
const CATALOGS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  automovie: {
    "@automovie/engine": "^3.0.0",
    "@automovie/motions": "^3.0.0",
  },
  default: { three: "^0.180.0" },
};

test("workspace completion keeps the original anchor users and default catalog", () => {
  const source: string = [
    '# dependency pins',
    'catalog:',
    '  yaml: "^2.7.0"',
    'catalogs: &all',
    '  automovie: &sdk',
    '    "@automovie/engine": "2.1.0"',
    '  separate: *sdk',
    'overrides: *sdk',
    'snapshot: *all',
    '',
  ].join("\n");
  const completed: string = completeScaffoldWorkspace(
    source,
    DIRECTORY,
    CATALOGS,
    () => undefined,
  );
  const originalSdk: Record<string, string> = { "@automovie/engine": "2.1.0" };
  const parsed: unknown = parse(completed);
  assert.ok(completed.includes('# dependency pins'));
  assert.deepEqual(parsed, {
    catalog: { yaml: "^2.7.0", three: "^0.180.0" },
    catalogs: {
      automovie: { ...originalSdk, "@automovie/motions": "^3.0.0" },
      separate: originalSdk,
    },
    overrides: originalSdk,
    snapshot: { automovie: originalSdk, separate: originalSdk },
  });
});

test("workspace completion resolves only unowned SDK siblings and preserves a no-op byte for byte", () => {
  const source: string = [
    "catalogs:",
    "  automovie:",
    '    "@automovie/engine": link:../sdk/engine',
    "overrides:",
    '  "@automovie/motions": "2.0.0"',
    '  "@automovie/assets": link:../shared/assets',
    "",
  ].join("\r\n");
  const catalogs: typeof CATALOGS = {
    automovie: { ...CATALOGS.automovie, "@automovie/viewer": "^3.0.0" },
  };
  const asked: string[] = [];
  const completed: string = completeScaffoldWorkspace(
    source,
    DIRECTORY,
    catalogs,
    (directories: ReadonlySet<string>, name: string): string => {
      asked.push(name);
      assert.deepEqual(
        [...directories],
        [path.resolve(DIRECTORY, "../sdk"), path.resolve(DIRECTORY, "../shared")],
      );
      return "link:../shared/viewer";
    },
  );
  const parsed: unknown = parse(completed);
  assert.deepEqual(asked, ["@automovie/viewer"]);
  assert.deepEqual(parsed, {
    catalogs: {
      automovie: {
        "@automovie/engine": "link:../sdk/engine",
        "@automovie/motions": "^3.0.0",
        "@automovie/viewer": "link:../shared/viewer",
      },
    },
    overrides: {
      "@automovie/motions": "2.0.0",
      "@automovie/assets": "link:../shared/assets",
    },
  });
  const unchanged: string = completed.replaceAll("\n", "\r\n");
  assert.equal(
    completeScaffoldWorkspace(unchanged, DIRECTORY, catalogs, () => {
      assert.fail("A complete workspace has no unowned entries to resolve.");
    }),
    unchanged,
  );
});

test("workspace completion refuses malformed YAML or catalog mappings before resolution", () => {
  const refuseLookup = (): never => {
    assert.fail("Malformed settings must be refused before lookup.");
  };
  assert.throws(
    () => completeScaffoldWorkspace("catalogs: [\n", DIRECTORY, CATALOGS, refuseLookup),
    YAMLParseError,
  );
  const malformed: readonly [string, RegExp][] = [
    ["catalogs: []\n", /catalogs must be a mapping/u],
    ["catalogs: { automovie: false }\n", /catalogs\.automovie must be a mapping/u],
    ["overrides: false\n", /overrides must be a mapping/u],
  ];
  for (const [source, reason] of malformed)
    assert.throws(
      () => completeScaffoldWorkspace(source, DIRECTORY, CATALOGS, refuseLookup),
      reason,
    );
});
