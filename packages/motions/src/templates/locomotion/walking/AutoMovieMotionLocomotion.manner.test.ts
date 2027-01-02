import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

const TRIPODS = { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 } as const;

describe("Legged gait declarations under a manner", (): void => {
  test("Legs.go accepts a drawn gait period", (): void => {
    const period = { type: "drawn" as const, law: "even" as const, key: "period", mean: 2, deviation: 0.25, per: "body" as const };
    const act = AutoMovieMotionLegs.go({
      id: "gait", from: STAGE_START, body: "walker", trunk: onPart("walker"),
      feet: TRIPODS, passes: 1, stride: { x: 0, z: 0.1 }, period, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "gait");
    assert.ok(act.statements.length > 0);
  });
});
