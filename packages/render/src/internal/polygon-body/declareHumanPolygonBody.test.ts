import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { declareHumanPolygonBody } from "./declareHumanPolygonBody";

const contacts: Parameters<typeof declareHumanPolygonBody>[2] = {
  give: 0.012, exclusions: [["hips", "head"], ["head", "chest"], ["hips", "chest"]],
};

describe("declareHumanPolygonBody", (): void => {
  test("declares every part, excluding the pairs the profile excludes, with the humanoid skin give", (): void => {
    const root: THREE.Group = new THREE.Group();
    const parts: Map<string, THREE.Mesh> = new Map(["hips", "chest", "head", "tail"].map((name: string): [string, THREE.Mesh] => [name, Object.assign(new THREE.Mesh(), { name })]));
    root.add(...parts.values());
    assert.throws(() => declareHumanPolygonBody(root, new Map(), contacts), /Missing polygon contact part/);
    assert.equal(readCollisionJointedBody(root), undefined);
    declareHumanPolygonBody(root, parts, contacts);
    const body: AutoMovieRenderCollisionSource.IJointedBody | undefined = readCollisionJointedBody(root);
    assert.ok(body !== undefined);
    assert.deepEqual(body.parts, [...parts.values()]);
    // The two joints and the pair that overlaps. A part on no link takes part in no exclusion.
    assert.deepEqual(body.exclusions.map((pair) => pair.map(({ name }) => name).sort().join("/")).sort(), ["chest/head", "chest/hips", "head/hips"]);
    assert.equal(body.give, 0.012);
    // The second instance uses the same names but owns its own meshes.
    const other = new THREE.Group();
    const copies = new Map<string, THREE.Mesh>();
    for (const [name, part] of parts) copies.set(name, part.clone());
    other.add(...copies.values());
    declareHumanPolygonBody(other, copies, { give: 0.01, exclusions: [] });
    function readOther(): void {
      const second = readCollisionJointedBody(other);
      assert.ok(second);
      assert.deepEqual(second.exclusions, []);
      assert.equal(second.give, 0.01);
      assert.equal(second.parts.length, copies.size);
      for (const part of second.parts) {
        assert.equal(part, copies.get(part.name));
        assert.equal(part.parent, other);
      }
    }
    readOther();
    other.clear();
    assert.equal(readCollisionJointedBody(other), undefined);
    other.add(...copies.values());
    readOther();

    const first = readCollisionJointedBody(root);
    assert.ok(first);
    assert.equal(first.give, 0.012);
    assert.deepEqual(first.parts, [...parts.values()]);
    assert.deepEqual(first.exclusions.map((pair) => pair.map(({ name }) => name).sort().join("/")).sort(),
      ["chest/head", "chest/hips", "head/hips"]);
    for (const part of first.parts) {
      assert.equal(part, parts.get(part.name));
      assert.equal(part.parent, root);
    }
    assert.equal(body.exclusions.length, 3);
  });
});
