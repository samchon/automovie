import type { IAutoMovieResolvedRig, IAutoMovieRigJoint } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { observePlacedScene } from "./observePlacedScene";

/** A mast of boxes, a jib that turns on it and a trolley that slides along the jib. */
const LINKS: readonly string[] = ["mast", "jib", "trolley"];

function joint(
  child: string,
  parent: string,
  position: readonly [number, number, number],
  motion: "turn" | "slide",
  direction: readonly [number, number, number],
): IAutoMovieRigJoint {
  const [x, y, z] = position;
  const [dx, dy, dz] = direction;
  return {
    id: child,
    parent,
    child,
    frame: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: {
      type: "axes",
      axes: [{ id: "travel", motion, direction: { x: dx, y: dy, z: dz }, range: null, rest: 0 }],
    },
  };
}

test("inspects a crane of boxes, whose parts stand in the frames of their joints", (): void => {
  const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
    AutoMovieKinematicsRigAdmission.admit({
      rig: {
        type: "rig",
        id: "crane",
        links: LINKS.map((id) => ({ id, mass: null, solids: [] })),
        joints: [
          joint("jib", "mast", [0, 2, 0], "turn", [0, 1, 0]),
          joint("trolley", "jib", [1, 0, 0], "slide", [1, 0, 0]),
        ],
      },
    });
  assert.ok(admitted.success);
  const rig: IAutoMovieResolvedRig = admitted.value;

  const object: THREE.Group = new THREE.Group();
  object.name = "crane";
  const [mast, jib, trolley] = LINKS.map((name: string): THREE.Mesh =>
    Object.assign(
      new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial()),
      { name },
    )) as [THREE.Mesh, THREE.Mesh, THREE.Mesh];
  object.add(mast.add(jib.add(trolley)));
  jib.position.set(0, 2, 0);
  trolley.position.set(1, 0, 0);
  const binding: ReturnType<typeof bindStagedBody> = bindStagedBody(
    { object, bones: new Map(), parts: new Map(Object.entries({ mast, jib, trolley })) },
    { rig, joints: LINKS.slice(1).map((id) => ({ id, parts: [id] })) },
  );

  // The mast stands at x = 3. The jib is turned by a quarter about y, and the
  // trolley slid by 0.4 along it, so that it stands 1.4 m toward -z.
  const half: number = Math.SQRT1_2;
  const frames: Float64Array = Float64Array.of(
    3, 0, 0, 0, 0, 0, 1,
    3, 2, 0, 0, half, 0, half,
    3, 2, -1.4, 0, half, 0, half,
  );
  binding.write({
    type: "present", frames, values: Float64Array.of(90, 0.4),
    velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
  });

  const scene: THREE.Scene = new THREE.Scene();
  scene.add(object);
  scene.updateMatrixWorld(true);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  for (const [index, { id }] of rig.links.entries()) {
    const part: THREE.Object3D = scene.getObjectByName(id)!;
    const [x, y, z, ...turn] = frames.subarray(7 * index, 7 * index + 7);
    const place: THREE.Vector3 = part.getWorldPosition(new THREE.Vector3());
    assert.ok(place.distanceTo(new THREE.Vector3(x, y, z)) <= 1e-6, `${id} stands at ${place.toArray()}`);
    const attitude: THREE.Quaternion = part.getWorldQuaternion(new THREE.Quaternion());
    assert.ok(
      1 - Math.abs(attitude.dot(new THREE.Quaternion().fromArray(turn))) <= 1e-12,
      `${id} is turned`,
    );
  }
  assert.deepEqual(observePlacedScene({ scene, camera }).findings, []);

  // The same inspection names a part of it that is broken.
  trolley.matrixAutoUpdate = true;
  trolley.matrixWorldAutoUpdate = true;
  trolley.quaternion.set(0, 0, 0, 2);
  scene.updateMatrixWorld(true);
  assert.ok(
    observePlacedScene({ scene, camera }).findings.some(({ paths }): boolean =>
      paths.some((path: string): boolean => path.includes("trolley")),
    ),
  );
});
