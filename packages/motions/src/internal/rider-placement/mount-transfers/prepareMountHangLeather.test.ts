import type { IAutoMovieAffordance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareMountHangLeather } from "./prepareMountHangLeather";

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

const LEVEL: IAutoMovieAffordance = affordance("level", "hinge", {
  rides: "leather",
  follows: { type: "ratio", id: "swing", ratio: -1 },
});

describe("prepareMountHangLeather", () => {
  test("finds the leather slider past the iron's level, below the swing", () => {
    const chain: IAutoMovieAffordance[] = [
      affordance("t", "stirrup", { rides: "level" }),
      LEVEL,
      affordance("leather", "slider", { rides: "swing", travel: 0.2, reverse: 0.0 }),
      affordance("swing", "hinge", { travel: 35 }),
    ];
    assert.equal(prepareMountHangLeather(chain, "t")?.id, "leather");
  });

  test("finds no leather on an iron of fixed length or above its swing", () => {
    const cases: [string, IAutoMovieAffordance[]][] = [
      [
        "fixed length",
        [
          affordance("t", "stirrup", { rides: "level" }),
          { ...LEVEL, rides: "swing" },
          affordance("swing", "hinge", {}),
        ],
      ],
      // A slider above the swing moves the whole saddle, not the leather.
      [
        "slider above the swing",
        [
          affordance("t", "stirrup", { rides: "swing" }),
          affordance("swing", "hinge", { rides: "s" }),
          affordance("s", "slider", {}),
        ],
      ],
      ["fixed tread", [affordance("t", "stirrup")]],
      ["undeclared carrier", [affordance("t", "stirrup", { rides: "gone" })]],
    ];
    for (const [name, affordances] of cases)
      assert.equal(prepareMountHangLeather(affordances, "t"), undefined, name);
  });
});
