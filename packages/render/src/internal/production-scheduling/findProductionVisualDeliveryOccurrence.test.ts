import type { IAutoMovieFilmTimelineSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { findProductionVisualDeliveryOccurrence } from "./findProductionVisualDeliveryOccurrence";

function segment(shot: string, startFrame: number, endFrame: number): IAutoMovieFilmTimelineSegment {
  return {
    shot,
    sourceInFrame: 0,
    sourceOutFrame: endFrame - startFrame,
    startFrame,
    endFrame,
    headHandleFrames: 0,
    tailHandleFrames: 0,
    transitionIn: { kind: "cut" },
    transitionOut: { kind: "cut" },
  };
}

describe("findProductionVisualDeliveryOccurrence", (): void => {
  test("names a segment by its index, film frame interval and shot", (): void => {
    assert.equal(findProductionVisualDeliveryOccurrence(segment("s:1", 12, 36), 3), "occurrence:3:12-36:s:1");
  });

  test("tells two occurrences of one shot apart by index and interval", (): void => {
    const first: string = findProductionVisualDeliveryOccurrence(segment("s", 0, 10), 0);
    const repeat: string = findProductionVisualDeliveryOccurrence(segment("s", 20, 30), 2);
    assert.notEqual(first, repeat);
    assert.equal(repeat, "occurrence:2:20-30:s");
  });
});
