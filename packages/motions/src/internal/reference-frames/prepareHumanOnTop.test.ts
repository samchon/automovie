import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareHumanOnTop } from "./prepareHumanOnTop";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";

const origin = { x: 0, y: 0, z: 0 };
const unit = { x: 1, y: 1, z: 1 };
const identity = { x: 0, y: 0, z: 0, w: 1 };
const yaw = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const upright = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

function deck(rotation: IAutoMovieQuaternion, height: number) {
  const read: IAutoMovieMotionHumanPropReader["frame"] = (film) => ({
    position: { x: film - 3, y: height, z: 2 },
    rotation,
  });
  return {
    offset: 4,
    prop(subject: string): IAutoMovieMotionHumanPropReader {
      if (subject !== "deck") throw refuseHumanMissing("prop", subject, ["deck"]);
      return {
        frame: read,
        prop: {
          subject,
          points: {},
          frame: read(4),
          affordances: [{
            id: "surface",
            kind: "surface",
            extent: null,
            width: 1.3,
            depth: 2,
            frame: { translation: origin, rotation: identity, scale: unit },
          }],
        },
      };
    },
  };
}

test("checks a yawed top in its own moving rectangle", (): void => {
  const contains = prepareHumanOnTop(deck(yaw, 0.5), { prop: "deck" });
  const slack = AutoMovieEngineFilmTolerance.REFINEMENT;
  for (const [time, point, expected] of [
    [0, { x: 1, y: 0.5 + slack / 2, z: 2 }, true],
    [0, { x: 2, y: 0.5, z: 2 }, true],
    [0, { x: 2.02, y: 0.5, z: 2 }, false],
    [0, { x: 1, y: 0.5 - 2 * slack, z: 2 }, false],
    [0.75, { x: 2.74, y: 0.5, z: 2 }, true],
    [0.75, { x: 2.76, y: 0.5, z: 2 }, false],
  ] as const) assert.equal(contains({ time, point }), expected);
});

test("refuses vertical, missing and misnamed tops", (): void => {
  for (const [context, props] of [
    [deck(upright, 0.5), { prop: "deck" }],
    [deck(yaw, 0.5), { prop: "not-a-deck" }],
    [deck(yaw, 0.5), { prop: "deck", site: "rail" }],
  ] as const) {
    assert(!prepareHumanOnTop(context, props)({
      time: 0,
      point: { x: 1, y: 0.5, z: 2 },
    }));
  }
});

test("prop binding propagates a broken placement callback", () => {
  const fault = new Error("broken placement callback");
  const bound = prepareHumanOnTop({ offset: 0, prop: () => { throw fault; } }, { prop: "deck" });
  assert.throws(() => bound({ time: 0, point: origin }), (caught) => caught === fault);
});
