
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { HUMAN_REACH_LEAN_LIMIT } from "./HUMAN_REACH_LEAN_LIMIT";
import { prepareHumanRangeLean } from "./prepareHumanRangeLean";

test(
  "scales a named lean share and refuses scaling past the whole range",
  () => {
    const ROUNDING: number = 1e-12;

    const lean = prepareHumanRangeLean();
    const share = (amount: Parameters<typeof lean>[0]): number =>
      requireMotionValue(lean(amount)) / HUMAN_REACH_LEAN_LIMIT;

    assert.ok(
      nclose(share({ level: "light", scale: 1.2 }), 0.3, ROUNDING),
      "a scaled level",
    );

    assert.match(readMotionFinding(lean({ level: "light", scale: 2 })).fix, /use the level half/);
    assert.match(readMotionFinding(lean({ level: "full", scale: 1.2 })).reason, /exceeds the whole range/);

    assert.ok(nclose(share({ type: "level", level: "half" }), 0.5, ROUNDING));
    assert.ok(nclose(share({ type: "scaled", level: "light", scale: 1.2 }), 0.3, ROUNDING));
    assert.ok(nclose(requireMotionValue(lean("half")), 0.5 * HUMAN_REACH_LEAN_LIMIT, ROUNDING));
  },
);
