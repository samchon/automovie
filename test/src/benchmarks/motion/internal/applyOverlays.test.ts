import assert from "node:assert/strict";
import path from "node:path";
import { test } from "vitest";

import { applyOverlays } from "./applyOverlays.ts";
import { expandOverlay } from "./expandOverlay.ts";

test("a session overlay reads all eleven selections together and applies disk and revision boundaries in order", async () => {
  const root = path.resolve("workspace");
  const file = (name: string) => path.resolve(root, name);
  const first = "986f88d4a95:";
  const last = "3537041cd8e:";
  const edits = await expandOverlay([first + "@sessions"]);
  assert.equal(edits.length, 11);
  assert.equal(edits[0], first + "packages/kinematics/src/");
  assert.equal(edits[1], first + "packages/compiler/src/");
  const anchor = "packages/compiler/src/first.ts";
  const disk = "packages/compiler/src/kept.ts";
  const deleted = "packages/compiler/src/deleted.ts";
  const sibling = "packages/compiler/src-old/kept.ts";
  const stored = new Map([[file(sibling), "earlier"], [file(deleted), "gone"]]);
  const log: string[] = [];
  await applyOverlays(stored, root, [...edits, disk, first + anchor, last + anchor], async (
    revision,
    paths,
  ) => {
    log.push(revision + "/" + paths.length);
    if (paths.length === 1) return new Map([[file(anchor), revision]]);
    assert.deepEqual(paths, edits.map((one) => one.slice(first.length)));
    return new Map(paths.map((name): [string, string] => [file(name.endsWith("/") ? name + "first.ts" : name), "selected"]));
  }, async (name) => {
    log.push(name);
    assert.equal(stored.get(file(anchor)), "selected");
    assert.ok(!stored.has(file(deleted)));
    stored.set(file(disk), "live");
  });
  assert.deepEqual(log, ["986f88d4a95/11", disk, "986f88d4a95/1", "3537041cd8e/1"]);
  assert.equal(stored.get(file(anchor)), "3537041cd8e");
  assert.equal(stored.get(file(sibling)), "earlier");
  assert.equal(stored.get(file(disk)), "live");
});

test("overlapping revision selections keep only explicitly selected tests and check every argument before reading", async () => {
  const root = path.resolve("workspace");
  const folder = "packages/engine/src/";
  const prefix = "1234567^:" + folder;
  const name = path.resolve(root, folder, "one.test.ts");
  const code = path.resolve(root, folder, "one.ts");
  const old = path.resolve(root, "packages/old.ts");
  const disk = async () => assert.fail("No disk source");
  for (const count of [32, 64]) {
    let calls = 0;
    const stored = new Map([[old, "delete"]]);
    const paths = Array.from({ length: count }, (_, index) => prefix + index + ".ts");
    const load = async (tree: string, names: readonly string[]) => {
      ++calls;
      assert.equal(tree, "1234567^");
      assert.equal(names.length, count + 3);
      return new Map([[name, "test"], [code, "code"], ...paths.map((
        one,
      ): [string, string] =>
        [path.resolve(root, one.slice(one.indexOf(":") + 1)), "source"])]);
    };
    await applyOverlays(stored, root, [prefix + "one.test.ts", ...paths, prefix, "1234567^:packages/old.ts"], load, disk);
    assert.equal(calls, 1);
    assert.equal(stored.size, count + 1);
    assert.equal(stored.get(code), "code");
    assert.ok(!stored.has(old) && !stored.has(name));
    await applyOverlays(stored, root, [prefix, prefix + "one.test.ts", ...paths, prefix + "one.ts"], load, disk);
    assert.equal(stored.get(name), "test");
    await assert.rejects(applyOverlays(stored, root, [prefix, prefix + "../invalid.ts"], load, disk));
    assert.equal(calls, 2);
  }
});

test("the rig session overlay keeps the original eleven selections and brings each provider from the requested tree", async () => {
  const tree = "1234567^:";
  const root = path.resolve("workspace");
  const original = await expandOverlay([tree + "@sessions"]);
  const alias = tree + "@sessions-rig";
  const disk = "packages/compiler/src/live.ts";
  const combined = await expandOverlay([alias, disk, "986f88d4a95:@sessions"]);
  assert.equal(original.length, 11);
  assert.deepEqual(combined.slice(0, 11), original);
  assert.equal(combined[27], disk);
  assert.deepEqual(combined.slice(28), original.map((one) => one.replace(tree, "986f88d4a95:")));
  const paths = combined.slice(0, 27);
  assert.equal(new Set(paths).size, 27);
  const providers = [
    "geometry/src/operations/AutoMovieGeometryRigReadingOperations.ts",
    ...["IOpenRig", "IModelTree", "chartSymmetries", "modelTree", "middleProjection", "resolveJointMotion"]
      .map((name) => "geometry/src/internal/rig-reading/" + name + ".ts"),
    "physics/src/services/index.ts",
    ...["SheetMechanics", "CordMechanics", "LinkInertia"].map((name) => "physics/src/services/AutoMoviePhysics" + name + ".ts"),
    "physics/src/internal/cord-mechanics/divideCord.ts",
    "physics/src/internal/cord-mechanics/fitCordLength.ts",
    "physics/src/internal/link-inertia/contentsAtRest.ts",
    "interface/src/staging/resolved/IAutoMovieResolvedStatement.ts",
    "interface/src/compiler/IAutoMovieCompilerMotionPhysics.ts",
  ].map((name) => "packages/" + name);
  assert.deepEqual(new Set(paths.slice(11)), new Set(providers.map((name) => tree + name)));
  const stored = new Map(providers.map((name): [string, string] => [path.resolve(root, name), "original"]));
  const unrelated = path.resolve(root, "packages/geometry/src/internal/rig-reading/checkRigJoints.ts");
  stored.set(unrelated, "original");
  let reads = 0;
  await applyOverlays(stored, root, paths, async (revision, names) => {
    ++reads;
    assert.equal(revision, "1234567^");
    assert.equal(names.length, 27);
    return new Map(names.map((name): [string, string] => [
      path.resolve(root, name.endsWith("/") ? name + "index.ts" : name), revision,
    ]));
  }, async () => assert.fail("Requested tree only"));
  assert.equal(reads, 1);
  for (const name of providers)
    assert.equal(stored.get(path.resolve(root, name)), "1234567^");
  assert.equal(stored.get(unrelated), "original");
});
