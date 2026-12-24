import type { AutoMovieHumanoidBone, IAutoMovieSkinRollHelper } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { prepareStagedRolls } from "./prepareStagedRolls";

function turn(x: number, y: number, z: number, degrees: number): THREE.Quaternion {
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(x, y, z), degrees * Math.PI / 180);
}

test("gives a helper its share of the roll of a bone, counted from the rest of both", (): void => {
  const [source, bone]: readonly THREE.Bone[] = [new THREE.Bone(), new THREE.Bone()];
  const rest: THREE.Quaternion = turn(0, 0, 1, 30);
  const held: THREE.Quaternion = turn(1, 0, 0, 20);
  source!.quaternion.copy(rest);
  bone!.quaternion.copy(held);
  bone!.matrixAutoUpdate = false;
  const { x, y, z, w } = held;
  const helper: IAutoMovieSkinRollHelper = { name: "leftUpperArmTwist", parent: "leftUpperArm", source: "leftUpperArm", rollAxis: "y", weight: -0.5,
    rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x, y, z, w }, scale: { x: 1, y: 1, z: 1 } } };
  const bones: ReadonlyMap<AutoMovieHumanoidBone, THREE.Object3D> = new Map([["leftUpperArm", source!]]);
  const roll: () => void = prepareStagedRolls({ bones, rollHelpers: [{ bone: bone!, helper }] });
  roll();
  assert.ok(1 - Math.abs(bone!.quaternion.dot(held)) <= 1e-14);

  source!.quaternion.copy(rest).multiply(turn(0, 1, 0, 80));
  roll();
  // Half of the roll goes back in the axes of the bone, and the rest of the helper turns with it.
  const expected: THREE.Quaternion = turn(0, 1, 0, -40).multiply(held);
  assert.ok(1 - Math.abs(bone!.quaternion.dot(expected)) <= 1e-14);
  assert.ok(new THREE.Quaternion().setFromRotationMatrix(bone!.matrix).angleTo(expected) <= 1e-6);

  // A bone that the model does not have turns nothing.
  prepareStagedRolls({ bones: new Map(), rollHelpers: [{ bone: bone!, helper }] })();
  assert.ok(1 - Math.abs(bone!.quaternion.dot(expected)) <= 1e-14);
});
