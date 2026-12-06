import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frontierOf } from "./frontierOf";
import { segmentOf } from "./segmentOf";

function named(name: string): THREE.Object3D {
  const object: THREE.Object3D = new THREE.Object3D();
  object.name = name;
  return object;
}

test("groups the nearest named descendants by name, looking through unnamed nodes", () => {
  const anchor: THREE.Object3D = named("rig");
  const wrapper: THREE.Object3D = named("");
  const arm: THREE.Object3D = named("arm");
  const otherArm: THREE.Object3D = named("arm");
  const head: THREE.Object3D = named("head");
  const hidden: THREE.Object3D = named("finger");
  anchor.add(wrapper, head);
  wrapper.add(arm, otherArm);
  arm.add(hidden);
  const frontier: ReadonlyMap<string, readonly THREE.Object3D[]> = frontierOf(anchor);
  assert.deepEqual([...frontier.keys()].sort(), ["arm", "head"]);
  assert.deepEqual(frontier.get("arm"), [arm, otherArm]);
});

test("names a unique segment plainly and repeated names by their order", () => {
  const anchor: THREE.Object3D = named("rig");
  const left: THREE.Object3D = named("arm");
  const right: THREE.Object3D = named("arm");
  const head: THREE.Object3D = named("head");
  anchor.add(left, right, head);
  const frontiers: Map<THREE.Object3D, ReadonlyMap<string, readonly THREE.Object3D[]>> = new Map();
  assert.equal(segmentOf(anchor, head, frontiers), "head");
  assert.equal(segmentOf(anchor, left, frontiers), "arm#0");
  assert.equal(segmentOf(anchor, right, frontiers), "arm#1");
  // The frontier is measured once per anchor and reused.
  assert.equal(frontiers.size, 1);
  assert.equal(segmentOf(anchor, named("loose"), undefined), "loose");
});
