import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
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

  test("finds none of the parts in a clone, whose parts carry new uuids", (): void => {
    const { root } = body();
    assert.equal(readCollisionJointedBody(root.clone()), undefined);
  });
});
