import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanTraceTimed } from "./IHumanTraceTimed";
import { prepareHumanTraceSurfaceSpans } from "./prepareHumanTraceSurfaceSpans";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function base(): Omit<IHumanTraceTimed, "timed" | "beats"> {
  return {
    points: [ORIGIN],
    pivot: ORIGIN,
    size: { scale: 1, extremes: [1, 1] },
    uses: [],
    local: (): IAutoMovieVector3 => ORIGIN,
  };
}

describe("prepareHumanTraceSurfaceSpans", () => {
  test("scales the optimal timing's spans onto the window, with exact ends", () => {
    const spans = prepareHumanTraceSurfaceSpans({
      ...base(),
      timed: {
        end: 4,
        surfaces: [
          { start: 0, end: 1 },
          { start: 3, end: 4 },
        ],
        at: (): IAutoMovieVector3 => ORIGIN,
      },
    } as IHumanTraceTimed);
    // Window [10, 12]: a second of the 4 s timing is half a second.
    assert.deepEqual(spans(10, 12), [
      { start: 10, end: 10.5 },
      { start: 11.5, end: 12 },
    ]);
  });

  test("returns a beat clock's spans as authored, whatever the window", () => {
    const surfaces = [{ start: 1, end: 2 }];
    const spans = prepareHumanTraceSurfaceSpans({
      ...base(),
      beats: { times: [1, 2], stops: [1, 2], surfaces },
    } as IHumanTraceTimed);
    assert.equal(spans(0, 100), surfaces);
  });
});
