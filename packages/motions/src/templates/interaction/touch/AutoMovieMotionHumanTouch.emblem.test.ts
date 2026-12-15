import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { AutoMovieMotionHumanTouch } from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

describe("AutoMovieMotionHumanTouch emblem rows", () => {
  /**
   * Each emblem row plays `touch` with the values its contract fixes.
   *
   * `handOnHeart`, `blownKiss` and `blownKissSend` are rows: a shipped
   * template under its own name with some parameters fixed, so a row inherits
   * the template's fit and refusals and must plan exactly what `touch` plans
   * for those values. The gallery bound these rows through internal presets
   * until they were published.
   *
   * Scenarios, on m-average with no other parameter:
   *
   * 1. `handOnHeart`: the right palm held on the left chest.
   * 2. `blownKiss`: the right fingertips tapped once on the mouth, held
   *    0.2 s, laid with the tangent up.
   * 3. `blownKissSend`: the palm held 0.3 s on the point 0.818 of the stature
   *    up and 0.254 of it ahead, facing down.
   *
   * Each row's end, events and contacts equal `touch`'s for those values.
   */
  test("plays touch with each row's fixed values", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
    const rows: {
      name: string;
      played: IAutoMovieMotionHumanPrepared;
      params: IAutoMovieMotionHumanTouch.IParams;
    }[] = [
      {
        name: "handOnHeart",
        played: requireMotionValue(AutoMovieMotionHumanTouch.handOnHeart(entry)),
        params: {
          target: { kind: "self", region: "chestLeft" },
          effector: "palm",
          kind: "hold",
          hand: "right",
        },
      },
      {
        name: "blownKiss",
        played: requireMotionValue(AutoMovieMotionHumanTouch.blownKiss(entry)),
        params: {
          target: { kind: "self", region: "mouth" },
          effector: "fingertips",
          kind: "tap",
          hand: "right",
          count: 1,
          hold: 0.2,
          tangent: "up",
        },
      },
      {
        name: "blownKissSend",
        played: requireMotionValue(AutoMovieMotionHumanTouch.blownKissSend(entry)),
        params: {
          target: {
            kind: "point",
            at: { x: 0, y: 0.818, z: 0.146 + 0.108 },
            frame: "stature",
            normal: { x: 0, y: -1, z: 0 },
          },
          effector: "palm",
          kind: "hold",
          hold: 0.3,
        },
      },
    ];
    for (const { name, played, params } of rows) {
      const expected: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanTouch.touch(
        { ...entry, params },
      ));
      assert.equal(played.end, expected.end, `${name} end`);
      assert.deepEqual(played.events, expected.events, `${name} events`);
      assert.deepEqual(played.contacts, expected.contacts, `${name} contacts`);
    }
  });
});
