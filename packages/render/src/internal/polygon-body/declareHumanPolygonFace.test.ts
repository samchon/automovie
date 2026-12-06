import * as THREE from "three";

import { readCollisionJointedBody } from "../collision-inspection/readCollisionJointedBody";
import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { declareHumanPolygonFace } from "./declareHumanPolygonFace";

function face(): [THREE.Group, THREE.Object3D[]] {
  const group: THREE.Group = new THREE.Group();
  const marks: THREE.Object3D[] = ["nose", "eye.left", "eye.right", "pupil.left", "pupil.right"].map((name: string): THREE.Object3D => {
    const mark: THREE.Mesh = new THREE.Mesh();
    mark.name = `human.cartoon.${name}`;
    group.add(mark);
    return mark;
  });
  return [group, marks];
}

describe("declareHumanPolygonFace", (): void => {
  test("adds the nose, eyes and pupils to the head's jointed body, excluding the contacts they are fitted into", (): void => {
    const root: THREE.Group = new THREE.Group();
    const head: THREE.Mesh = new THREE.Mesh();
    const [group, [nose, leftEye, rightEye, leftPupil, rightPupil]] = face();
    root.add(head);
    head.add(group);
    declareHumanPolygonFace(root, head, group, undefined);
    const body: AutoMovieRenderCollisionSource.IJointedBody | undefined = readCollisionJointedBody(root);
    assert.ok(body !== undefined);
    assert.deepEqual(body.parts, [head, nose, leftEye, rightEye, leftPupil, rightPupil]);
    assert.deepEqual(body.exclusions, [
      [head, nose],
      [head, leftEye],
      [head, rightEye],
      [leftEye, leftPupil],
      [rightEye, rightPupil],
    ]);
    assert.equal(body.give, 0);
  });

  test("extends an existing body's parts, exclusions and give", (): void => {
    const root: THREE.Group = new THREE.Group();
    const head: THREE.Mesh = new THREE.Mesh();
    const chest: THREE.Mesh = new THREE.Mesh();
    const [group, marks] = face();
    root.add(head, chest);
    head.add(group);
    declareHumanPolygonFace(root, head, group, { parts: [head, chest], exclusions: [[head, chest]], give: 0.004 });
    const body: AutoMovieRenderCollisionSource.IJointedBody | undefined = readCollisionJointedBody(root);
    assert.deepEqual(body?.parts, [head, chest, ...marks]);
    assert.deepEqual(body?.exclusions[0], [head, chest]);
    assert.equal(body?.give, 0.004);
  });
});
