import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareStrikingHeldPoint } from "./prepareStrikingHeldPoint";

describe("prepareStrikingHeldPoint", () => {
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = {
    side: "right",
    tip: { x: 0, y: 0, z: 1.0 },
    axis: { x: 0, y: 0, z: 1 },
    edge: { x: 0, y: 1, z: 0 },
    rolls: false,
    length: 1.0,
    span: [0, 1.0],
  };

  test("places a point `back` metres behind the tip in the hand's world frame", () => {
    const h: number = Math.SQRT1_2;
    // +90 deg about +Y carries local +Z to world +X.
    const quarter: IAutoMovieQuaternion = { x: 0, y: h, z: 0, w: h };
    const atTip = prepareStrikingHeldPoint(tool, 0);
    const atMid = prepareStrikingHeldPoint(tool, 0.4);
    const frame = { point: { x: 1, y: 2, z: -3 }, rotation: quarter };

    const tip = atTip(frame);
    assert.ok(Math.hypot(tip.x - 2.0, tip.y - 2, tip.z + 3) < 1e-12);
    const mid = atMid(frame);
    assert.ok(Math.hypot(mid.x - 1.6, mid.y - 2, mid.z + 3) < 1e-12);
  });
});
