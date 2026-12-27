import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { bindCollisionJointedBody } from "./bindCollisionJointedBody";
import { readCollisionJointedBody } from "./readCollisionJointedBody";

function body(): { root: THREE.Group; parts: [THREE.Mesh, THREE.Mesh, THREE.Mesh] } {
  const root: THREE.Group = new THREE.Group();
  const parts: [THREE.Mesh, THREE.Mesh, THREE.Mesh] = [new THREE.Mesh(), new THREE.Mesh(), new THREE.Mesh()];
  const [pelvis, thigh, shin] = parts;
  root.add(pelvis);
  pelvis.add(thigh);
  thigh.add(shin);
  bindCollisionJointedBody(root, {
    parts,
    exclusions: [
      [pelvis, thigh],
      [thigh, shin],
    ],
    give: 0.002,
  });
  return { root, parts };
}

describe("readCollisionJointedBody", (): void => {
  test("reads back the bound parts, exclusions and give", (): void => {
    const { root, parts } = body();
    assert.deepEqual(readCollisionJointedBody(root), {
      parts,
      exclusions: [
        [parts[0], parts[1]],
        [parts[1], parts[2]],
      ],
      give: 0.002,
    } satisfies AutoMovieRenderCollisionSource.IJointedBody);
  });

  test("keeps the surviving parts and drops each exclusion that names a removed one", (): void => {
    const { root, parts } = body();
    parts[2].removeFromParent();
    assert.deepEqual(readCollisionJointedBody(root), {
      parts: [parts[0], parts[1]],
      exclusions: [[parts[0], parts[1]]],
      give: 0.002,
    });
  });

  test("reads nothing for an unbound root or once no recorded part remains", (): void => {
    assert.equal(readCollisionJointedBody(new THREE.Group()), undefined);
    const { root, parts } = body();
    parts[0].removeFromParent();
    assert.equal(readCollisionJointedBody(root), undefined);
  });

  test("reads a clone's own parts and exclusions through the uuids stamped at binding", (): void => {
    const { root } = body();
    const clone: THREE.Group = root.clone();
    const pelvis: THREE.Object3D = clone.children[0]!;
    const thigh: THREE.Object3D = pelvis.children[0]!;
    const shin: THREE.Object3D = thigh.children[0]!;
    assert.deepEqual(readCollisionJointedBody(clone), {
      parts: [pelvis, thigh, shin],
      exclusions: [
        [pelvis, thigh],
        [thigh, shin],
      ],
      give: 0.002,
    });
  });

  test("reads the depths and links back, on a clone too, and drops what names a removed part", (): void => {
    const { root, parts: [pelvis, thigh, shin] } = body();
    bindCollisionJointedBody(root, {
      parts: [pelvis, thigh, shin],
      exclusions: [],
      depths: [[pelvis, thigh, 0.01], [thigh, shin, 0.02]],
      links: [[pelvis, shin]],
      give: 0,
    });
    assert.deepEqual(readCollisionJointedBody(root)?.depths, [[pelvis, thigh, 0.01], [thigh, shin, 0.02]]);
    const clone: THREE.Group = root.clone();
    const copy: THREE.Object3D = clone.children[0]!;
    const below: THREE.Object3D = copy.children[0]!;
    assert.deepEqual(readCollisionJointedBody(clone), {
      parts: [copy, below, below.children[0]!],
      exclusions: [],
      depths: [[copy, below, 0.01], [below, below.children[0]!, 0.02]],
      links: [[copy, below.children[0]!]],
      give: 0,
    });
    shin.removeFromParent();
    assert.deepEqual(readCollisionJointedBody(root), {
      parts: [pelvis, thigh], exclusions: [], depths: [[pelvis, thigh, 0.01]], links: [[pelvis]], give: 0,
    });
  });

  test("keeps a clone's exclusions after a sibling is inserted before a part", (): void => {
    const { root } = body();
    const clone: THREE.Group = root.clone();
    const pelvis: THREE.Object3D = clone.children[0]!;
    clone.add(new THREE.Mesh());
    clone.children.unshift(clone.children.pop()!);
    assert.equal(readCollisionJointedBody(clone)?.exclusions[0]?.[0], pelvis);
  });
});
