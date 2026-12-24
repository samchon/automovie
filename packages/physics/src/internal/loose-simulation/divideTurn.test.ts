import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { divideTurn } from "./divideTurn";

const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
/** Two hinges in a row that divide a turn, the second within 20 degrees. */
const rig: IAutoMovieResolvedRig = {
  rig: {
    type: "rig", id: "one", location: { file: "turn.ts", line: 1, column: 1 }, links: ["root", "near", "far"].map((id) => ({ id, solids: [], mass: null })),
    joints: [["root", "near"], ["near", "far"]].map(([parent, child]) => ({
      id: child, parent, child, frame: { position: zero, rotation: still }, motion: { type: "axes", axes: [{ id: "bend", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
    })),
  },
  digest: "one",
  links: ["root", "near", "far"].map((id, k) => ({ id, parent: k - 1, last: 2, joint: k - 1, first: k - 1, count: k === 0 ? 0 : 1 })),
  coordinates: [90, 20].map((most, k) => ({ of: k === 0 ? "near" : "far", axis: "bend", link: k + 1, motion: "turn", unit: "deg", least: -most, most, rest: 5 * k, by: null })),
  sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
};

describe("A turn that several loose joints divide", (): void => {
  test("the part with the smaller share follows the other one from its rest", (): void => {
    assert.deepEqual(divideTurn(rig, [0, 1], [0.75, 0.25], Float64Array.of(30, 0), 0), { follower: 1, value: 5 + (0.25 / 0.75) * 30, slopes: [{ coordinate: 0, slope: 0.25 / 0.75 }] });
    assert.deepEqual(divideTurn(rig, [0, 1], [0.25, 0.75], Float64Array.of(0, 10), 0), { follower: 0, value: (0.25 / 0.75) * 5, slopes: [{ coordinate: 1, slope: 0.25 / 0.75 }] });
  });

  test("a part at its bound stays there, and the other one goes on alone", (): void => {
    assert.deepEqual(divideTurn(rig, [0, 1], [0.25, 0.75], Float64Array.of(40, 20), 0), { follower: 1, value: 20, slopes: [{ coordinate: 0, slope: 0 }] });
  });
});
