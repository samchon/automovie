import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionClosing } from "./AutoMovieMotionClosing";

useStageCompiler();

describe("Members that close on a thing of a known size", (): void => {
  test("come to the stated angles together, stay there while the hold lasts and stand open at its end", (): void => {
    const lift = { body: "arm", of: "lift" };
    const bend = { body: "arm", of: "bend" };
    const open = [{ coordinate: lift, value: 55, spread: 0.5 }, { coordinate: bend, value: -60, spread: 0.5 }] as const;
    const played = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "block", half: { x: 0.08, y: 0.08, z: 0.08 }, mass: null, at: { x: 0, y: 0.72, z: 0.72 } })],
      statements: [AutoMovieMotionClosing.close({
        id: "clamps", from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.002, lasts: 0.8,
        opens: open, members: [], stands: [{ coordinate: lift, value: 45, spread: 0.5 }, { coordinate: bend, value: -75, spread: 0.5 }], parts: { bends: open, begins: 0.3, solid: 0.05 },
      })],
    });
    const stood = (second: number): readonly [lift: number, bend: number] => [played.value("arm", "lift", second), played.value("arm", "bend", second)];
    for (const [second, up, out] of [[0.4, 55, -60], [1, 45, -75], [1.25, 45, -75], [1.5, 45, -75], [1.8, 55, -60]] as const) {
      const [lifted, bent] = stood(second);
      assertNear(lifted, up, `lift at ${second}`, 0.51);
      assertNear(bent, out, `bend at ${second}`, 0.51);
    }
    const [halfway] = stood(0.7);
    assert.ok(halfway > 46 && halfway < 54, `both are on their way at 0.7: ${halfway}`);
  });
});
