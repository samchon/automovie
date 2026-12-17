import assert from "node:assert/strict";
import * as THREE from "three";

import type { createExportWalker } from "./createExportWalker";
import type { readExportWalk } from "./readExportWalk";

/** Check sampled propagation separately from the directly measured skin. */
export function checkWalkContributions(
  source: ReturnType<typeof createExportWalker>, received: Awaited<ReturnType<typeof readExportWalk>>,
): number {
  const { bones } = source.skeleton;
  const parents = bones.map(({ parent }) =>
    parent ? bones.findIndex(({ bone }) => bone === parent) + 1 : 0,
  );
  const lengths = bones.map(({ rest }) =>
    new THREE.Vector3().copy(rest.translation).length(),
  );
  const original = source.eyes.map((p) => new THREE.Vector3(...p));
  const gap = original[0]!.distanceTo(original[1]!) + 0.004;
  for (const [i, point] of original.entries()) {
    point.x += i === 0 ? 0.002 : -0.002;
    assert.ok(
      new THREE.Vector3().fromArray(received.restEyes, 3 * i).distanceTo(point) <= 1e-6,
    );
  }
  assert.equal(received.frames.length, source.frames.length);
  let maximum = 0;
  for (const [i, { eyes, position, rotations }] of received.frames.entries()) {
    const { root, joints } = source.frames[i]!;
    const posed = source.walk.eyes.map((index, side) => {
      const point = new THREE.Vector3().fromArray(eyes, side * 3);
      const joint = joints.find(({ bone }) => bone === bones[index]!.bone)!;
      assert.ok(point.distanceTo(joint.worldPosition) <= 0.0005);
      return point;
    });
    assert.ok(Math.abs(posed[0]!.distanceTo(posed[1]!) - gap) <= 1e-6);
    // Each ancestor's rotation error displaces the next rigid edge by
    // at most its length times the accumulated unit-radius chord. Carry
    // this to each module's farthest vertex, including the distal offset.
    const offsets = [
      new THREE.Vector3().fromArray(position).distanceTo(root.translation),
    ];
    const turns = [chord(rotations[0]!, root.rotation)];
    for (const [k, { bone }] of bones.entries()) {
      const parent = parents[k]!;
      const local = joints.find((joint) => joint.bone === bone)!.localRotation;
      const offset = offsets[parent]! + lengths[k]! * turns[parent]!;
      const turn = turns[parent]! + chord(rotations[k + 1]!, local);
      offsets.push(offset);
      turns.push(turn);
      maximum = Math.max(maximum, offset + turn * source.radii[k]!);
    }
  }
  assert.ok(maximum <= 0.0005, JSON.stringify({ maximum }));
  return maximum;
}

/** A rotation through theta moves a unit point by at most 2 sin(theta / 2). */
function chord(values: number[], local: THREE.QuaternionLike): number {
  const a = new THREE.Quaternion().fromArray(values).normalize();
  const b = new THREE.Quaternion().copy(local).normalize();
  const sign = a.dot(b) < 0 ? -1 : 1;
  const d = Math.hypot(
    a.x - sign * b.x,
    a.y - sign * b.y,
    a.z - sign * b.z,
    a.w - sign * b.w,
  );
  return 2 * d * Math.sqrt(1 - d * d / 4);
}
