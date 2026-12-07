import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
} from "@automovie/interface";

import { listHumanTethersForProp } from "./listHumanTethersForProp";

function prop(subject: string, tethers?: IAutoMovieMotionHumanTether[]): IAutoMovieMotionHumanProp {
  return {
    subject,
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    ...(tethers === undefined ? {} : { tethers }),
  };
}

describe("listHumanTethersForProp", () => {
  test("collects only tethers targeting the given prop in owner and declaration order", () => {
    const lure = prop("lure");
    const t1: IAutoMovieMotionHumanTether = {
      id: "line-1",
      from: "tip",
      to: { prop: "lure", point: "eye" },
      length: { kind: "free", metres: 2 },
    };
    const tOther: IAutoMovieMotionHumanTether = {
      id: "other",
      from: "tip",
      to: { prop: "buoy", point: "ring" },
      length: { kind: "free", metres: 3 },
    };
    const t2: IAutoMovieMotionHumanTether = {
      id: "line-2",
      from: "ring",
      to: { prop: "lure", point: "tail" },
      length: { kind: "free", metres: 1 },
    };
    const rodA = prop("rodA", [t1, tOther]);
    const rodB = prop("rodB", [t2]);

    const found = listHumanTethersForProp(lure, [rodA, lure, rodB]);
    assert.deepEqual(
      found.map(({ owner, tether }) => [owner.subject, tether.id]),
      [
        ["rodA", "line-1"],
        ["rodB", "line-2"],
      ],
    );
  });
});
