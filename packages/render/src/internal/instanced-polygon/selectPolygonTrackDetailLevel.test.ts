import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS } from "./DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS";
import { selectPolygonTrackDetailLevel } from "./selectPolygonTrackDetailLevel";

describe("selectPolygonTrackDetailLevel", (): void => {
  test("selects full, body and distant levels at exact pixel threshold boundaries", (): void => {
    const { fullPixels, bodyPixels } = DEFAULT_POLYGON_TRACK_DETAIL_THRESHOLDS;
    assert.equal(selectPolygonTrackDetailLevel(fullPixels + 1), "full");
    assert.equal(selectPolygonTrackDetailLevel(fullPixels), "full");
    assert.equal(selectPolygonTrackDetailLevel(fullPixels - 0.01), "body");
    assert.equal(selectPolygonTrackDetailLevel(bodyPixels), "body");
    assert.equal(selectPolygonTrackDetailLevel(bodyPixels - 0.01), "distant");
    assert.equal(selectPolygonTrackDetailLevel(0), "distant");
  });

  test("honors custom thresholds supplied by a shot", (): void => {
    const custom = { fullPixels: 80, bodyPixels: 20, distantRateDivisor: 4 };
    assert.equal(selectPolygonTrackDetailLevel(80, custom), "full");
    assert.equal(selectPolygonTrackDetailLevel(50, custom), "body");
    assert.equal(selectPolygonTrackDetailLevel(19.9, custom), "distant");
  });
});
