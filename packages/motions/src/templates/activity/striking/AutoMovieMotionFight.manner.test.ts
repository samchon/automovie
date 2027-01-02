import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionFight } from "./AutoMovieMotionFight";

const draw = (key: string, mean: number) =>
  ({ type: "drawn" as const, law: "even" as const, key, mean, deviation: mean / 8, per: "occurrence" as const });

const BASE_STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};

const BASE_TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, lowers: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};

describe("Fight declarations under a manner", (): void => {
  test("guard accepts drawn stance beat durations", (): void => {
    const act = AutoMovieMotionFight.guard({
      id: "guard", from: STAGE_START, body: "fighter", lead: "left", ground: onPart("ground", "top"),
      stance: { ...BASE_STANCE, still: draw("still", 0.3), loads: draw("loads", 0.3), passes: draw("passes", 0.16), guard: draw("guard", 0.2) },
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "guard");
    assert.ok(act.statements.length > 0);
  });

  test("strike accepts drawn wind, drive and settle durations", (): void => {
    const act = AutoMovieMotionFight.strike({
      id: "jab", from: STAGE_START, body: "fighter", lead: "left", ground: onPart("ground", "top"),
      stance: BASE_STANCE,
      blow: { ...AutoMovieMotionFight.BLOWS.jab, drives: draw("drives", 0.24) },
      timing: { ...BASE_TIMING, winds: draw("winds", 0.35), settles: draw("settles", 0.45) },
      against: null, speed: null,
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "jab");
    assert.ok(act.statements.length > 0);
  });
});
