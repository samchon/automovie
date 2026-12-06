import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { stirrup } from "./stirrup";

const FRAME = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function affordance(
  id: string,
  kind: IAutoMovieAffordance["kind"],
  over: Partial<Pick<IAutoMovieAffordance, "width" | "depth">> = {},
): IAutoMovieAffordance {
  return { id, kind, frame: FRAME, extent: null, ...over };
}

describe("stirrup", () => {
  test("finds the named stirrup with a tread of both width and depth", () => {
    const left = affordance("leftStirrup", "stirrup", { width: 0.12, depth: 0.05 });
    const found = stirrup(
      [affordance("seat", "seat"), left, affordance("rightStirrup", "stirrup", { width: 0.12, depth: 0.05 })],
      "leftStirrup",
    );
    assert.equal(found, left);
  });

  test("refuses a tread without both dimensions, another kind or another name", () => {
    const cases: [string, IAutoMovieAffordance[]][] = [
      ["no depth", [affordance("s", "stirrup", { width: 0.12 })]],
      ["no width", [affordance("s", "stirrup", { depth: 0.05 })]],
      ["pedal", [affordance("s", "pedal", { width: 0.12, depth: 0.05 })]],
      ["other name", [affordance("t", "stirrup", { width: 0.12, depth: 0.05 })]],
    ];
    for (const [name, affordances] of cases) assert.equal(stirrup(affordances, "s"), undefined, name);
  });
});
