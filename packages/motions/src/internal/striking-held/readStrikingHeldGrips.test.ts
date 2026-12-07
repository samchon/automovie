import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanStrikingHeld } from "@automovie/interface";

import { readStrikingHeldGrips } from "./readStrikingHeldGrips";

const BARE: IAutoMovieMotionHumanStrikingHeld.ITool = {
  side: "left",
  tip: { x: 0, y: 0, z: 0 },
  axis: { x: 0, y: 0, z: 1 },
  edge: { x: 1, y: 0, z: 0 },
  rolls: false,
  length: 0,
  span: null,
};

describe("readStrikingHeldGrips", () => {
  test("returns no contact windows for a bare hand and a full-action grip window for a held prop", () => {
    assert.deepEqual(readStrikingHeldGrips(BARE), []);
    const withProp: IAutoMovieMotionHumanStrikingHeld.ITool = {
      ...BARE,
      prop: "baton",
      held: {
        side: "left",
        prop: "baton",
        grip: "power",
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        affordances: [],
      },
    };
    const windows = readStrikingHeldGrips(withProp);
    assert.equal(windows.length, 1);
    assert.equal(windows[0]!.part, "leftHand");
    assert.equal(windows[0]!.kind, "grip");
    assert.equal(windows[0]!.start, 0);
    assert.equal(windows[0]!.end, 1);
  });
});
