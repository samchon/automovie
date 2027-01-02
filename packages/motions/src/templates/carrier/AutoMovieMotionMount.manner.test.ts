import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ZERO } from "../../internal/statement/ZERO";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { tilted } from "../../internal/whole-body/tilted";
import { AutoMovieMotionMount } from "./AutoMovieMotionMount";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SEAT_HOLD: IAutoMovieDirections = { ...tilted(50), x: bounded(0.06), y: ZERO, z: bounded(0.06), turnY: bounded(20) };
const FOOT_HOLD: IAutoMovieDirections = { ...tilted(15), x: bounded(0.06), y: ZERO, z: bounded(0.06), turnY: bounded(30) };
const draw = (key: string, mean: number) =>
  ({ type: "drawn" as const, law: "even" as const, key, mean, deviation: mean / 8, per: "occurrence" as const });

describe("Mount declarations under a manner", (): void => {
  test("mount and dismount accept drawn beat durations", (): void => {
    const passes = { behind: { out: 0.35, up: 0.25, ahead: -0.55 }, over: { out: -0.3, up: 0.25, ahead: -0.45 } } as const;
    const common = {
      from: STAGE_START, body: "rider", on: onPart("bench", "top"), side: "left" as const,
      holds: [{ a: shifted(onPart("bench", "top"), { x: 0.24, y: 0.22, z: 0.26 }), b: onPart("rider", "leftPalm"), hold: OPEN }],
      step: null,
      rests: { a: { type: "projected" as const, from: shifted(onPart("bench", "top"), { x: -0.26, z: 0 }), onto: ["ground"] }, b: onPart("rider", "rightSole"), hold: FOOT_HOLD },
      passes, clears: 0.02, mount: "bench", seatHold: SEAT_HOLD,
    };
    const mount = AutoMovieMotionMount.mount({
      ...common, id: "on",
      times: { holds: draw("holds", 0.8), behind: draw("behind", 0.45), over: draw("over", 0.4), planted: draw("planted", 0.45), seated: draw("seated", 0.45) },
    });
    const dismount = AutoMovieMotionMount.dismount({
      ...common, id: "off", footHold: FOOT_HOLD, onto: ["ground"],
      landing: { out: 0.32, otherAhead: -0.08, hipsAhead: 0 },
      times: { rises: draw("rises", 0.45), over: draw("over", 0.45), behind: draw("behind", 0.4), down: draw("down", 0.5), stands: draw("stands", 0.45) },
    });
    assert.equal(mount.type, "group");
    assert.equal(dismount.type, "group");
  });
});
