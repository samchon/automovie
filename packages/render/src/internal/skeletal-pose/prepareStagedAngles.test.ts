import assert from "node:assert/strict";
import type { IAutoMovieResolvedJointAngles, IAutoMovieRestFrame, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IStagedJoint } from "./IStagedJoint";
import { prepareStagedAngles } from "./prepareStagedAngles";

const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

function turn({ x, y, z }: IAutoMovieVector3, degrees: number): THREE.Quaternion {
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), degrees * Math.PI / 180);
}

/** Attitude of the carrier in the world, and of the joint in the carrier. */
const CARRIER: THREE.Quaternion = turn(Z, 50).multiply(turn(X, -70));
const MOUNT: THREE.Quaternion = turn(Y, 35);

/** Read an attitude of the arm in its joint. The rig turns the arm as a ball, which knows none of the three angles. */
function read(axes: IStagedJoint["axes"], attitude: THREE.Quaternion, rest?: IAutoMovieRestFrame, id: string = "arm"): IAutoMovieResolvedJointAngles | null {
  const { x, y, z, w } = MOUNT;
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "body", location: { file: "rigs.ts", line: 1, column: 1 },
    links: ["body", "arm"].map((link) => ({ id: link, mass: null, solids: [] })),
    joints: [{ id: "arm", parent: "body", child: "arm", frame: { position: { x: 0, y: 1, z: 0 }, rotation: { x, y, z, w } },
      motion: { type: "ball", axis: Z, side: X, x: { range: null, rest: 0 }, y: { range: null, rest: 0 }, twist: { range: null, rest: 0 } } }],
  } });
  assert.ok(rig.success);
  const angles: ReturnType<typeof prepareStagedAngles> = prepareStagedAngles(rig.value, { id, parts: [], axes }, rest);
  if (!angles) return null;
  const arm: THREE.Quaternion = CARRIER.clone().multiply(MOUNT).multiply(attitude);
  return angles(Float64Array.of(0, 0, 0, ...CARRIER.toArray(), 0, 1, 0, ...arm.toArray()));
}

function near(angles: IAutoMovieResolvedJointAngles | null, flexion: number, abduction: number, twist: number): void {
  assert.ok(angles);
  for (const [name, value] of Object.entries({ flexion, abduction, twist }))
    assert.ok(Math.abs(angles[name as keyof IAutoMovieResolvedJointAngles] - value) <= 1e-9, `${name}: ${JSON.stringify(angles)}`);
}

describe("prepareStagedAngles", (): void => {
  const flexion = { channel: "flexion", direction: X, unit: "deg", range: [-90, 90] } as const;
  const abduction = { channel: "abduction", direction: Y, unit: "deg", range: [-10, 180] } as const;
  const twist = { channel: "twist", direction: Z, unit: "deg", range: [-90, 90] } as const;

  test("reads the angles in the order of the joint, also where the middle one passes 90 degrees", (): void => {
    // The list goes from the child to the parent, so the last one is applied last and stands first in the product.
    near(read([flexion, abduction, twist], turn(Z, 10).multiply(turn(Y, 100)).multiply(turn(X, 20))), 20, 100, 10);
    near(read([twist, flexion, abduction], turn(Y, 100).multiply(turn(X, 20)).multiply(turn(Z, 10))), 20, 100, 10);
    near(read([twist, abduction, flexion], turn(X, 20).multiply(turn(Y, 100)).multiply(turn(Z, 10))), 20, 100, 10);
  });

  test("counts from what the rest is in clinical angles", (): void => {
    near(read([flexion, abduction, twist], turn(Y, 30), { abduction: { sign: 1, neutral: 45 } }), 0, 75, 0);
    near(read([flexion, abduction, twist], turn(X, 30), { flexion: { sign: -1, neutral: 5 } }), -25, 0, 0);
  });

  test("has no angles for the root, an unknown joint or one about other axes", (): void => {
    const none: THREE.Quaternion = new THREE.Quaternion();
    assert.equal(read([flexion, abduction, twist], none, undefined, "body"), null);
    assert.equal(read([flexion, abduction, twist], none, undefined, "leg"), null);
    assert.equal(read([{ channel: "travel", direction: X, unit: "deg", range: null }], none), null);
  });
});
