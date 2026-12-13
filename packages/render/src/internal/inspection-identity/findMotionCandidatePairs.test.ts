import type { IAutoMovieSubjectBox } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { bindCollisionJointedBody } from "../collision-inspection/bindCollisionJointedBody";
import type { ILayerState } from "./ILayerState";
import { findMotionCandidatePairs } from "./findMotionCandidatePairs";
import { readInstant } from "./readInstant";

test("skips stationary bounds and preserves clone exclusions when one or both partners move", (): void => {
  const body: THREE.Group = new THREE.Group();
  const box: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const joint: THREE.Mesh = new THREE.Mesh(box, material);
  const arm: THREE.Mesh = new THREE.Mesh(box, material);
  joint.name = "joint";
  arm.name = "arm";
  body.add(joint, arm);
  bindCollisionJointedBody(body, {
    parts: [joint, arm],
    exclusions: [[joint, arm]],
    give: 0,
  });
  const root: THREE.Group = body.clone();
  const prop: THREE.Mesh = new THREE.Mesh(box, material);
  prop.name = "prop";
  root.add(prop);
  let reads: number = 0;
  function sample(seconds: number): ILayerState {
    root.updateMatrixWorld(true);
    const state: ILayerState = readInstant(
      seconds,
      [{ id: "main", root, localSeconds: seconds }],
      { posedVertices: 0 },
      { contact: (): never => assert.fail("unexpected narrow phase") },
      true,
    ).layers.get("main")!;
    const motion: Map<string, ICollisionMotionPose> = new Map();
    for (const [id, pose] of state.motion)
      motion.set(id, {
        ...pose,
        get box(): IAutoMovieSubjectBox {
          ++reads;
          return pose.box;
        },
      });
    return { ...state, motion };
  }
  const start: ILayerState = sample(0);
  assert.deepEqual(findMotionCandidatePairs(start, sample(1)), []);
  assert.equal(reads, 0);

  // A half-metre translation meets the threshold for the unit boxes.
  root.getObjectByName("arm")!.position.x = 0.5;
  assert.deepEqual(findMotionCandidatePairs(start, sample(2)), [
    ["arm", "prop"],
  ]);
  prop.position.x = -0.5;
  assert.deepEqual(findMotionCandidatePairs(start, sample(3)), [
    ["arm", "prop"],
    ["joint", "prop"],
  ]);
});
