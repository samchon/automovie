import type { IAutoMoviePreparePhysicalGeometry, IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collisionCapsule } from "./collisionCapsule";

test("encloses a segment in a capsule centred on it and turned from up onto its axis", () => {
  const group: IAutoMovieSceneCollision.IGroup = { id: "rig", kind: "rigid-assembly" };
  const segment: THREE.Line3 = new THREE.Line3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 2));
  const part: IAutoMovieSceneCollision.IPart = collisionCapsule("pole", group, segment, new THREE.Vector3(0, 0, 2), 2, 0.1);
  assert.equal(part.id, "pole");
  assert.equal(part.group, group);
  assert.ok(part.geometry !== null && part.geometry.kind === "shape");
  const collider: IAutoMoviePreparePhysicalGeometry.ICollider = part.geometry.collider;
  assert.equal(part.geometry.basis, "enclosing");
  assert.equal(collider.body, "pole");
  assert.equal(collider.bone, "root");
  assert.deepEqual(collider.pose.position, { x: 0, y: 0, z: 1 });
  // Up (0, 1, 0) onto +z is a quarter turn about +x.
  const rotation: THREE.Quaternion = new THREE.Quaternion(collider.pose.rotation.x, collider.pose.rotation.y, collider.pose.rotation.z, collider.pose.rotation.w);
  assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(rotation).distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-12);
  assert.ok(rotation.angleTo(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)) < 1e-7);
  assert.deepEqual(collider.shape, {
    id: "pole",
    material: "displayed",
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    kind: "capsule",
    radius: 0.1,
    halfLength: 1,
  });
});
