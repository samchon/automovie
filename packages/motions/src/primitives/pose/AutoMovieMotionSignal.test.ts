import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionSignal } from "./AutoMovieMotionSignal";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

/** Degrees by which a joint may miss its value: the tolerance of the staging. */
const ANGLE: number = 0.51;

describe("Coordinates that follow a signal", (): void => {
  test("shapes come at their times, are held, shared and left for a pause", (): void => {
    const played = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionSignal.speak({
          id: "speaks",
          from: STAGE_START,
          body: "arm",
          shapes: {
            open: [{ of: "bend", value: 30 }, { of: "lift", value: 10 }],
            shut: [{ of: "bend", value: -10 }],
          },
          owns: [{ of: "bend", value: -80 }],
          cues: [
            { shape: "open", begin: 0.5, end: 0.7 },
            { shape: "shut", begin: 0.7, end: 1.5 },
            { shape: "open", begin: 2, end: 2.1, share: 0.5 },
          ],
          change: 0.2,
        }),
      ],
    });
    assertNear(played.second("speaks/end"), 2.2, "end");
    for (const [second, bend, lift] of [
      [0.4, -80, 40], // still at rest
      [0.6, -50, 50], // the middle of a short cue
      [0.8, -90, 40],
      [1.1, -90, 40], // a long cue is held
      [1.4, -90, 40],
      [1.75, -80, 40], // a pause
      [2.05, -65, 45], // half of a shape
      [2.2, -80, 40],
      [3, -80, 40],
    ] as const) {
      assertNear(played.value("arm", "bend", second), bend, `bend at ${second}`, ANGLE);
      assertNear(played.value("arm", "lift", second), lift, `lift at ${second}`, ANGLE);
    }
    for (let frame: number = 0; frame <= 60; ++frame) {
      const bend: number = played.value("arm", "bend", frame / 20);
      assert.ok(bend >= -90 - ANGLE && bend <= -50 + ANGLE, `no shape is passed: ${bend}`);
    }
  });

  test("numbers move each coordinate through its own table", (): void => {
    const start = [6, 1, -60] as const;
    const { stick } = excavatorPose(...start);
    const played = playActs({
      seconds: 7,
      bodies: [placeExcavator({ id: "machine", at: { x: 0, y: 0, z: 0 }, start })],
      statements: [
        AutoMovieMotionSignal.measure({
          id: "follows",
          from: STAGE_START,
          body: "machine",
          ramp: 0,
          samples: [
            { second: 0, number: 600 },
            { second: 3, number: 1400 },
            { second: 6, number: 2400 },
          ],
          reads: [
            { of: "stick", owned: true, rows: [{ number: 800, value: stick }, { number: 2000, value: stick - 8 }] },
            { of: "swing", owned: false, rows: [{ number: 800, value: 0 }, { number: 2000, value: 12 }] },
          ],
        }),
      ],
    });
    assertNear(played.second("follows/end"), 6, "end");
    for (const [second, share] of [[0, 0], [3, 0.5], [6, 1]] as const) {
      assertNear(played.value("machine", "stick", second), stick - 8 * share, `stick at ${second}`, ANGLE);
    }
    for (const [second, share] of [[0, 0], [3, 0.5]] as const) {
      assertNear(played.value("machine", "swing", second), 12 * share, `swing at ${second}`, ANGLE);
    }
    // An unowned addition with `ramp: 0` ends at `follows/end` (6 s of a 7 s staging), so its value is 12 from the left and 0 from the right.
    assertNear(played.value("machine", "swing", 6, undefined, "left"), 12, "swing at 6 (left)", ANGLE);
    assertNear(played.value("machine", "swing", 6, undefined, "right"), 0, "swing at 6 (right)", ANGLE);
  });
});
