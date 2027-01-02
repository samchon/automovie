import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

const draw = (key: string, mean: number) =>
  ({ type: "drawn" as const, law: "even" as const, key, mean, deviation: mean / 8, per: "occurrence" as const });

describe("Floor, seat and kneel declarations under a manner", (): void => {
  test("floor down and up accept drawn pauses", (): void => {
    const own = { body: "actor", ground: underFeet("actor", STAGE_START), side: "right", form: AutoMovieMotionFloor.FORM } as const;
    const down = AutoMovieMotionFloor.down({ ...own, id: "down", from: STAGE_START, until: at("up/begin"), onto: "seat", still: draw("lowers", 0.3) });
    const up = AutoMovieMotionFloor.up({ ...own, id: "up", from: at("down/end"), stood: STAGE_START, off: "seat", still: draw("waits", 0.3) });
    assert.equal(down.type, "group");
    assert.equal(up.type, "group");
  });

  test("seat sit and rise accept drawn lowering and gathering durations", (): void => {
    const on = onPart("stool", "top");
    const sit = AutoMovieMotionSeat.sit({
      id: "down", from: STAGE_START, until: at("up/begin"), body: "actor", on,
      seconds: { lowers: draw("lowers", 0.66), sits: 0.54 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0.08,
    });
    const rise = AutoMovieMotionSeat.rise({
      id: "up", from: at("down/end"), body: "actor", on,
      seconds: { gathers: draw("gathers", 0.35), rises: 0.3, stands: 0.35 }, gatherLean: 0.43, riseLean: 0.1,
    });
    assert.equal(sit.type, "group");
    assert.equal(rise.type, "group");
  });

  test("kneel accepts a drawn hold duration", (): void => {
    const act = AutoMovieMotionKneel.kneel({
      id: "kneel", from: STAGE_START, body: "actor", ground: underFeet("actor", STAGE_START), still: 0.3,
      side: "right", on: "one", leans: 0, form: AutoMovieMotionKneel.FORM, braced: false, rises: true,
      seconds: { ...AutoMovieMotionKneel.SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold: draw("hold", 0.3) },
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "kneel");
  });
});
