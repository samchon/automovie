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
  const countReads = (depth: number): number => {
    let frameReads: number = 0;
    const joints: IAutoMovieRigJoint[] = Array.from({ length: depth }, (_, i): IAutoMovieRigJoint => {
      const base: IAutoMovieRigJoint = joint(i === 0 ? "mast" : `link-${i - 1}`, `link-${i}`, 0.25);
      const storedFrame: IAutoMovieRigJoint["frame"] = base.frame;
      return {
        ...base,
        get frame(): IAutoMovieRigJoint["frame"] {
          ++frameReads;
          return storedFrame;
        },
      };
    });
    const drawnRig: IAutoMovieSkinRig = drawn(joints);
    const stagedRig: IAutoMovieResolvedRig = staged(joints);
    frameReads = 0;
    const result = listSlidingLinks(drawnRig, stagedRig);
    assert.deepEqual([...result], []);
    return frameReads;
  };
  const reads20: number = countReads(20);
  const reads40: number = countReads(40);
  // Linear memoization scales ~2x from 20 to 40 links (236 reads vs 1,700+ quadratic on old code).
  assert.ok(reads40 <= 300, `expected <= 300 frame reads at depth 40, got ${reads40}`);
  assert.ok(reads40 <= reads20 * 2.2, `expected linear scaling from ${reads20} to ${reads40}`);
});
