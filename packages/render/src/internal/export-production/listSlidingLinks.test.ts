import type { IAutoMovieResolvedRig, IAutoMovieRigJoint, IAutoMovieSkinRig } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listSlidingLinks } from "./listSlidingLinks";

function joint(parent: string, child: string, y: number, motion: "turn" | "slide" = "turn"): IAutoMovieRigJoint {
  return {
    id: child, parent, child,
    frame: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: [{ id: "way", motion, direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
  };
}
function drawn(joints: readonly IAutoMovieRigJoint[]): IAutoMovieSkinRig {
  return {
    rig: {
      type: "rig", id: "lift", location: { file: "lift.ts", line: 1, column: 1 }, joints,
      links: ["mast", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })),
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
function staged(joints: readonly IAutoMovieRigJoint[]): IAutoMovieResolvedRig {
  const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: drawn(joints).rig });
  assert.ok(admitted.success);
  return admitted.value;
}
const list = (a: readonly IAutoMovieRigJoint[], b: readonly IAutoMovieRigJoint[]): readonly string[] =>
  [...listSlidingLinks(drawn(a), staged(b))].sort();

test("lists what a joint of either rig slides", (): void => {
  const arm: IAutoMovieRigJoint = joint("mast", "arm", 1);
  assert.deepEqual([...listSlidingLinks(undefined, staged([joint("mast", "cage", 1, "slide")]))], ["cage"]);
  assert.deepEqual(list([arm], [arm]), []);
  assert.deepEqual(list([arm, joint("arm", "claw", 0.5, "slide")], [arm]), ["claw"]);
});

test("lists what both rigs hold from unlike places, and nothing that only the drawn one has", (): void => {
  const arm: IAutoMovieRigJoint = joint("mast", "arm", 1);
  const hand: IAutoMovieRigJoint = joint("arm", "hand", 1);
  assert.deepEqual(list([arm, joint("arm", "hand", 1.25)], [arm, hand]), ["hand"]);
  // The arms stand apart, so the equal offsets of the hands are taken in unlike frames.
  assert.deepEqual(list([joint("mast", "arm", 1.5), hand], [arm, hand]), ["arm", "hand"]);
  assert.deepEqual(list([arm, joint("arm", "wrist", 0.5), joint("wrist", "hand", 0.5)], [arm, hand]), ["hand"]);
});
