import type { IAutoMovieAffordance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareMountHangSwing } from "./prepareMountHangSwing";

const FRAME = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function affordance(
  id: string,
  kind: IAutoMovieAffordance["kind"],
  over: Partial<Omit<IAutoMovieAffordance, "id" | "kind" | "frame" | "extent">> = {},
): IAutoMovieAffordance {
  return { id, kind, frame: FRAME, extent: null, ...over };
}

/** The stirrup chain: tread → level (follows the swing) → leather → swing. */
const LEATHERED: IAutoMovieAffordance[] = [
  affordance("leftStirrup", "stirrup", { rides: "leftStirrupLevel" }),
  affordance("leftStirrupLevel", "hinge", {
    rides: "leftStirrupLeather",
    follows: { type: "ratio", id: "leftStirrupSwing", ratio: -1 },
  }),
  affordance("leftStirrupLeather", "slider", { rides: "leftStirrupSwing", travel: 0.1, reverse: 0.1 }),
  affordance("leftStirrupSwing", "hinge", { travel: 35 }),
];

describe("prepareMountHangSwing", () => {
  test("passes the level and the leather to the swing hinge", () => {
    assert.equal(prepareMountHangSwing(LEATHERED, "leftStirrup")?.id, "leftStirrupSwing");
  });

  test("finds the swing of an iron with no leather slider, as before", () => {
    const fixed: IAutoMovieAffordance[] = [
      affordance("t", "stirrup", { rides: "level" }),
      affordance("level", "hinge", { rides: "swing", follows: { type: "ratio", id: "swing", ratio: -1 } }),
      affordance("swing", "hinge", { travel: 35 }),
    ];
    assert.equal(prepareMountHangSwing(fixed, "t")?.id, "swing");
  });

  test("takes the topmost independent hinge of a chain", () => {
    const stacked: IAutoMovieAffordance[] = [
      affordance("t", "stirrup", { rides: "low" }),
      affordance("low", "hinge", { rides: "slide" }),
      affordance("slide", "slider", { rides: "high" }),
      affordance("high", "hinge", {}),
    ];
    assert.equal(prepareMountHangSwing(stacked, "t")?.id, "high");
  });

  test("finds no swing for a tread that does not hang", () => {
    const cases: [string, IAutoMovieAffordance[]][] = [
      ["fixed tread", [affordance("t", "stirrup")]],
      ["missing tread", []],
      // A level that follows a swing the chain never reaches.
      [
        "dangling follower",
        [
          affordance("t", "stirrup", { rides: "level" }),
          affordance("level", "hinge", { follows: { type: "ratio", id: "x", ratio: 1 } }),
        ],
      ],
      // A slider alone carries no swing.
      ["slider only", [affordance("t", "stirrup", { rides: "s" }), affordance("s", "slider", {})]],
      // The walk stops at a carrier that is neither a hinge nor a slider.
      [
        "other carrier",
        [
          affordance("t", "stirrup", { rides: "knob" }),
          affordance("knob", "knob", { rides: "swing" }),
          affordance("swing", "hinge", {}),
        ],
      ],
      // A ride to an undeclared id.
      ["undeclared carrier", [affordance("t", "stirrup", { rides: "gone" })]],
    ];
    for (const [name, affordances] of cases)
      assert.equal(prepareMountHangSwing(affordances, "t"), undefined, name);
  });
});
