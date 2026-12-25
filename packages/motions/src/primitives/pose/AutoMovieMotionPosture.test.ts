import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const bodies = [placeReacher({ id: "arm", length: 0.4, at: { x: 0, y: 0, z: 0 } })];
const lift = { body: "arm", of: "lift" };
const bend = { body: "arm", of: "bend" };

describe("Values of joints that are the act", (): void => {
  test("a posture is reached at its second and shown for its time", (): void => {
    const played = playActs({
      seconds: 2, bodies,
      statements: [AutoMovieMotionPosture.show({ id: "shows", from: STAGE_START, bends: [{ coordinate: lift, value: 70 }, { coordinate: bend, value: -30, spread: 0.2 }], arrives: 0.8, lasts: 0.7 })],
    });
    assertNear(played.second("shows/end"), 1.5, "end");
    for (const second of [0.8, 1.1, 1.5]) {
      assertNear(played.value("arm", "lift", second), 70, `lift at ${second}`, 0.51);
      assertNear(played.value("arm", "bend", second), -30, `bend at ${second}`, 0.21);
    }
    assert.ok(played.value("arm", "lift", 0.4) < 69, "it is on its way");
  });

  test("a run of postures passes each, and a joint that one does not name goes on across it", (): void => {
    const played = playActs({
      seconds: 2, bodies,
      statements: [AutoMovieMotionPosture.play({
        id: "plays", from: STAGE_START, body: "arm", pace: { type: "keyed" },
        keys: [
          { when: 0.5, values: [{ of: "lift", value: 50 }, { of: "bend", value: -60 }] },
          { when: 0.4, values: [{ of: "lift", value: 20 }] },
          { when: 0.6, values: [{ of: "lift", value: 60 }, { of: "bend", value: -120 }] },
        ],
      })],
    });
    for (const [index, second, value] of [[0, 0.5, 50], [1, 0.9, 20], [2, 1.5, 60]] as const) {
      assertNear(played.second(`plays/key${index}`), second, `key ${index}`);
      assertNear(played.value("arm", "lift", second), value, `lift at ${second}`, 0.51);
    }
    const across: number = played.value("arm", "bend", 0.9);
    assert.ok(across < -65 && across > -115, `the bend stands at ${across}`);
  });

  test("a rhythm repeats alike in every pass", (): void => {
    const played = playActs({
      seconds: 3, bodies,
      statements: [AutoMovieMotionPosture.groove({
        id: "sways", from: STAGE_START, period: { least: 0.8, most: 0.8 }, count: 3,
        voices: [{
          phase: 0, body: "arm", pace: { type: "keyed" },
          keys: [{ share: 0, values: [{ of: "lift", value: 40 }] }, { share: 0.5, values: [{ of: "lift", value: 60 }] }, { share: 1, values: [{ of: "lift", value: 40 }] }],
        }],
      })],
    });
    assertNear(played.second("sways/end"), 2.4, "end");
    for (const pass of [0, 1, 2]) {
      assertNear(played.value("arm", "lift", 0.8 * (pass + 0.5)), 60, `top of pass ${pass}`, 0.01);
      assertNear(played.value("arm", "lift", 0.8 * pass + 0.2), played.value("arm", "lift", 0.2), `pass ${pass} is like the first`, 0.5);
    }
  });

  test("a movement lies over what the joints do and leaves with its end", (): void => {
    const played = playActs({
      seconds: 3, bodies,
      statements: [AutoMovieMotionPosture.layOver({
        id: "shakes", from: STAGE_START, lasts: 2, ramp: 0.5, on: [{ type: "coordinate", coordinate: bend, factor: 1 }],
        law: { type: "wave", period: 1, sines: [{ amplitude: 5, phase: 0 }] },
      })],
    });
    // Over the rest value of -80 degrees, once the ramp has passed.
    assertNear(played.value("arm", "bend", 0.75), -85, "low", 0.05);
    assertNear(played.value("arm", "bend", 1.25), -75, "high", 0.05);
    for (const second of [2, 2.6, 3]) assertNear(played.value("arm", "bend", second), -80, `rest at ${second}`, 0.05);
  });

  test("joints follow those of another body by the couplings of their place", (): void => {
    const driver = (joint: string) => ({ thing: ["driver"], joint });
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "driver", length: 0.4, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "arm", length: 0.4, at: { x: 2, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionPosture.play({
          id: "plays", from: STAGE_START, body: "driver", pace: { type: "keyed" },
          keys: [{ when: 0.5, values: [{ of: "turn", value: 30 }, { of: "lift", value: 40 }] }, { when: 0.5, values: [{ of: "turn", value: 30 }, { of: "lift", value: 50 }] }, { when: 0.5, values: [{ of: "turn", value: 30 }, { of: "lift", value: 60 }] }],
        }),
        AutoMovieMotionPosture.follow({
          id: "follows", from: STAGE_START, lasts: null,
          members: [
            { joint: driver("lift"), as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
            { joint: driver("turn"), as: { type: "coordinate", coordinate: { body: "driver", of: "turn" } } },
            { joint: { thing: ["arm"], joint: "lift" }, as: { type: "coordinate", coordinate: { body: "arm", of: "lift" } } },
            { joint: { thing: ["arm"], joint: "turn" }, as: { type: "coordinate", coordinate: { body: "arm", of: "turn" } } },
          ],
          couplings: [
            { type: "table", leader: driver("lift"), follower: { thing: ["arm"], joint: "lift" }, rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }] },
            { type: "sum", range: { least: 0, most: 0 }, terms: [{ coordinate: { thing: ["arm"], joint: "turn" }, factor: 1 }, {
              coordinate: driver("lift"), factor: -1, table: { rows: [{ at: 40, value: 0 }, { at: 60, value: 1 }] }, times: driver("turn"),
            }] },
          ],
        }),
      ],
    });
    for (const [second, lift, turn] of [[0.5, 40, 0], [1, 50, 15], [1.5, 60, 30]] as const) {
      assertNear(played.value("arm", "lift", second), lift, `lift at ${second}`, 0.51);
      assertNear(played.value("arm", "turn", second), turn, `turn at ${second}`, 1.02);
    }
  });
});
