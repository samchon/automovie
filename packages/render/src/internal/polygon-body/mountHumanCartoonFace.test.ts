import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mountHumanCartoonFace } from "./mountHumanCartoonFace";

/** A head whose front is the plane x = 0.12 for |z| <= 0.05 and absent beyond. */
const head: Parameters<typeof mountHumanCartoonFace>[1] = {
  min: [-0.1, -0.1, -0.1],
  max: [0.1, 0.1, 0.1],
  frontAt: (_y: number, z: number): number | undefined => (Math.abs(z) <= 0.05 ? 0.12 : undefined),
};

function mark(positions: number[]): [THREE.Group, THREE.Mesh] {
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const part: THREE.Mesh = new THREE.Mesh(geometry);
  part.position.set(0, 0.01, 0);
  const face: THREE.Group = new THREE.Group();
  face.add(part);
  return [face, part];
}

describe("mountHumanCartoonFace", (): void => {
  test("bakes each part's transform and seats its points on the front, keeping their offset from the bounds' front", (): void => {
    const [face, part] = mark([0.1, 0, 0, 0.11, 0.02, 0.01, 0.1, 0.5, 0]);
    mountHumanCartoonFace(face, head);
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = part.geometry.getAttribute("position");
    // x = front + (x - max.x); y is clamped into the bounds.
    assert.ok(Math.abs(position.getX(0) - 0.12) < 1e-7 && Math.abs(position.getY(0) - 0.01) < 1e-7);
    assert.ok(Math.abs(position.getX(1) - 0.13) < 1e-7 && Math.abs(position.getY(1) - 0.03) < 1e-7);
    assert.ok(Math.abs(position.getY(2) - 0.1) < 1e-7);
    assert.deepEqual([part.position.toArray(), part.quaternion.toArray(), part.scale.toArray()], [[0, 0, 0], [0, 0, 0, 1], [1, 1, 1]]);
  });

  test("pulls a point past the silhouette back to the last supported side position", (): void => {
    const [face, part] = mark([0.1, 0, 0.2, 0.1, 0, 0, 0.1, 0.01, 0]);
    mountHumanCartoonFace(face, head);
    const z: number = part.geometry.getAttribute("position").getZ(0);
    // Bisection toward the centre resolves the edge at 0.05 to 0.2 / 2^16.
    assert.ok(z <= 0.05 && 0.05 - z < 0.2 / 2 ** 16);
  });

  test("refuses a part that is not a mesh and a front with no centre support", (): void => {
    const face: THREE.Group = new THREE.Group();
    face.add(new THREE.Group());
    assert.throws((): void => mountHumanCartoonFace(face, head), /must be a mesh/u);
    const [unsupported] = mark([0.1, 0, 0.2, 0.1, 0, 0, 0.1, 0.01, 0]);
    assert.throws((): void => mountHumanCartoonFace(unsupported, { ...head, frontAt: (): undefined => undefined }), /no centre support/u);
  });
});
