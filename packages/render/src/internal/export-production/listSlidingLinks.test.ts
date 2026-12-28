import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigJoint, IAutoMovieSkinRig } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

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
      type: "rig", id: "lift", joints,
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

test("memoizes ancestor frame comparisons across a deep chain in linear time", (): void => {
  const depth: number = 40;
  const joints: IAutoMovieRigJoint[] = Array.from({ length: depth }, (_, i): IAutoMovieRigJoint =>
    joint(i === 0 ? "mast" : `link-${i - 1}`, `link-${i}`, 0.25),
  );
  const drawnRig: IAutoMovieSkinRig = drawn(joints);
  const stagedRig: IAutoMovieResolvedRig = staged(joints);
  const hypotSpy = vi.spyOn(AutoMovieGeometryMath, "hypot");
  try {
    const result = listSlidingLinks(drawnRig, stagedRig);
    assert.deepEqual([...result], []);
    // Linear memoization checks each link at most once (~80 hypot calls), not O(L^2) (~1,600+).
    assert.ok(hypotSpy.mock.calls.length <= 160, `expected <= 160 hypot calls, got ${hypotSpy.mock.calls.length}`);
  } finally {
    hypotSpy.mockRestore();
  }
});
