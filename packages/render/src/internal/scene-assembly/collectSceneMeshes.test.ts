import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, Line, Mesh } from "three";

import { collectSceneMeshes } from "./collectSceneMeshes";

test("returns the original meshes in traversal order and skips lines", () => {
  const root = new Group();
  const first = new Mesh();
  const nested = new Group();
  const second = new Mesh();
  root.add(first, nested, new Line());
  nested.add(second);

  const meshes = collectSceneMeshes(root);
  assert.equal(meshes.length, 2);
  assert.strictEqual(meshes[0], first);
  assert.strictEqual(meshes[1], second);
});

test("includes a mesh at the root and returns fresh results after traversal", () => {
  const root = new Mesh();
  const child = new Mesh();
  root.add(child);
  const first = collectSceneMeshes(root);
  assert.equal(first.length, 2);
  assert.strictEqual(first[0], root);
  assert.strictEqual(first[1], child);
  first.pop();

  const next = collectSceneMeshes(root);
  assert.notStrictEqual(next, first);
  assert.equal(next.length, 2);
  assert.strictEqual(next[1], child);
});
