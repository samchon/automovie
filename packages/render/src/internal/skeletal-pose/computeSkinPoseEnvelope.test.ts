import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { computeSkinPoseEnvelope } from "./computeSkinPoseEnvelope";
import { createSkinPose } from "./createSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";

interface IRigged {
  readonly pose: ISkinPose;
  readonly position: THREE.BufferAttribute;
}

function rigged(method: "linear" | "dual-quaternion", offsets: number[], turn: number = 0): IRigged {
  const bones: THREE.Bone[] = offsets.map((x: number): THREE.Bone => {
    const bone: THREE.Bone = new THREE.Bone();
    bone.position.set(x, 0, 0);
    bone.updateMatrixWorld(true);
    return bone;
  });
  for (const last of bones.slice(-1)) {
    last.rotation.z = turn;
    last.updateMatrixWorld(true);
  }
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const position: THREE.BufferAttribute = new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0], 3);
  geometry.setAttribute("position", position);
  const pose: ISkinPose = createSkinPose({
    geometry,
    skeleton: new THREE.Skeleton(bones, bones.map((): THREE.Matrix4 => new THREE.Matrix4())),
    morphTargetInfluences: undefined,
    bindMatrix: new THREE.Matrix4(),
    bindMatrixInverse: new THREE.Matrix4(),
    method,
  });
  refreshSkinPosePalette(pose, Int32Array.from(offsets.keys()));
  return { pose, position };
}

describe("computeSkinPoseEnvelope", (): void => {
  test("centres the sphere on the anchor image and grows the rest radius by the spread, then pads it", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0, 2, 3]);
    assert.equal(computeSkinPoseEnvelope(pose, Int32Array.of(0, 1, 2), position, position.version), true);
    // The rest sphere is centred at the origin with radius 1; the images sit
    // at x = 0, 2 and 3, and x = 2 is nearest its farthest other image (2 m).
    assert.deepEqual([pose.rest.center.toArray(), pose.rest.radius], [[0, 0, 0], 1]);
    assert.deepEqual(pose.envelope.center.toArray(), [2, 0, 0]);
    assert.equal(pose.envelope.radius, 3 + (2 + 3) * SKIN_GPU_RELATIVE_ERROR);
    assert.deepEqual(pose.restPosition, { attribute: position, version: position.version });
  });

  test("anchors on the lowest slot when reaches tie", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0, 4]);
    computeSkinPoseEnvelope(pose, Int32Array.of(0, 1), position, 0);
    assert.deepEqual(pose.envelope.center.toArray(), [0, 0, 0]);
  });

  test("divides the spread by the least dual alignment and refuses one at or below a quarter", (): void => {
    const { pose: loose, position }: IRigged = rigged("dual-quaternion", [0, 1], Math.PI * 0.9);
    assert.equal(computeSkinPoseEnvelope(loose, Int32Array.of(0, 1), position, 0), false);
    const turn: number = Math.PI / 3;
    const { pose: near }: IRigged = rigged("dual-quaternion", [0, 1], turn);
    assert.equal(computeSkinPoseEnvelope(near, Int32Array.of(0, 1), position, 0), true);
    const least: number = Math.cos(turn / 2);
    assert.ok(Math.abs(near.envelope.radius - (1 + 1 / least) * (1 + SKIN_GPU_RELATIVE_ERROR)) < 1e-6);
  });

  test("refuses a skin without weighted joints", (): void => {
    const { pose, position }: IRigged = rigged("linear", [0]);
    assert.equal(computeSkinPoseEnvelope(pose, new Int32Array(0), position, 0), false);
  });
});
