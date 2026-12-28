import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { findStatement } from "../test/staging/findStatement";
import { STAGE_START } from "../test/staging/STAGE_START";
import { at } from "./at";
import { comes } from "./comes";
import { labelled } from "./labelled";

describe("When a moment comes after another one", (): void => {
  test.each([0, 0.2])("a posture preserves the zero rule for a sum of %s seconds", (extra) => {
    const when = { type: "sum" as const, terms: [{ value: 0.3 }, { value: -0.3 }, { value: extra }] };
    const act = AutoMovieMotionPosture.play({
      id: "raise", body: "panel", from: STAGE_START, pace: { type: "keyed" },
      keys: [{ when, values: [{ of: "angle", value: 10 }] }],
    });
    const bounds = findStatement(act, "key0", "instant").bounds;
    assert.equal(bounds?.length, 1);
    assert.deepEqual(bounds?.[0], { after: at("@Posture/begin"), least: 0, prefers: when, exactZero: true });
  });

  test("no time makes both one moment, and any other time is a wish", (): void => {
    const begin = at("begin");
    assert.deepEqual(comes("met", begin, 0).bounds, [{ after: begin, least: 0, most: 0 }]);
    assert.deepEqual(comes("met", begin, 0.3).bounds, [{ after: begin, least: 0, prefers: 0.3 }]);
    assert.deepEqual(labelled("Meeting").lasts("met", 0).moments, [comes("end", at("@Meeting/met"), 0)]);
  });
});
