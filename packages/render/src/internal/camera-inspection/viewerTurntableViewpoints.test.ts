import { VIEWPOINT_MARGIN } from "./VIEWPOINT_MARGIN";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import { viewerTurntableViewpoints } from "./viewerTurntableViewpoints";

function ids(viewpoints: IAutoMovieRenderViewerViewpoint[]): string[] {
  return viewpoints.map((viewpoint: IAutoMovieRenderViewerViewpoint): string => viewpoint.id);
}

describe("viewerTurntableViewpoints", (): void => {
  test("walks each elevation ring through its evenly spaced azimuths, ring by ring", (): void => {
    const viewpoints: IAutoMovieRenderViewerViewpoint[] = viewerTurntableViewpoints({
      azimuthCount: 4,
      elevationsDeg: [0, 30],
    });
    assert.deepEqual(ids(viewpoints), [
      "az000-el000",
      "az090-el000",
      "az180-el000",
      "az270-el000",
      "az000-el030",
      "az090-el030",
      "az180-el030",
      "az270-el030",
    ]);
    assert.deepEqual(
      viewpoints.map((viewpoint: IAutoMovieRenderViewerViewpoint): number => viewpoint.azimuthDeg),
      [0, 90, 180, 270, 0, 90, 180, 270],
    );
    assert.deepEqual(
      viewpoints.map((viewpoint: IAutoMovieRenderViewerViewpoint): number => viewpoint.elevationDeg),
      [0, 0, 0, 0, 30, 30, 30, 30],
    );
  });

  test("labels a negative elevation with n and rounds a label to whole degrees", (): void => {
    const viewpoints: IAutoMovieRenderViewerViewpoint[] = viewerTurntableViewpoints({
      azimuthCount: 7,
      elevationsDeg: [-15],
    });
    // 360 / 7 * k = 0, 51.43, 102.86, 154.29, 205.71, 257.14, 308.57
    assert.deepEqual(ids(viewpoints), [
      "az000-eln015",
      "az051-eln015",
      "az103-eln015",
      "az154-eln015",
      "az206-eln015",
      "az257-eln015",
      "az309-eln015",
    ]);
    const [, second] = viewpoints;
    assert.ok(second !== undefined && Math.abs(second.azimuthDeg - 360 / 7) < 1e-12, "the viewpoint keeps the unrounded azimuth");
  });

  test("defaults the distance factor to 1.25 and carries a stated one on every viewpoint", (): void => {
    for (const viewpoint of viewerTurntableViewpoints({ azimuthCount: 3, elevationsDeg: [0] }))
      assert.equal(viewpoint.distanceFactor, VIEWPOINT_MARGIN);
    for (const viewpoint of viewerTurntableViewpoints({ azimuthCount: 3, elevationsDeg: [0], distanceFactor: 3 }))
      assert.equal(viewpoint.distanceFactor, 3);
  });

  test("makes a single azimuth stand at zero", (): void => {
    assert.deepEqual(
      viewerTurntableViewpoints({ azimuthCount: 1, elevationsDeg: [90] }),
      [{ id: "az000-el090", azimuthDeg: 0, elevationDeg: 90, distanceFactor: VIEWPOINT_MARGIN }],
    );
  });

  test("refuses an invalid plan with its reason", (): void => {
    assert.throws(
      () => viewerTurntableViewpoints({ azimuthCount: 0, elevationsDeg: [0] }),
      /^RangeError: turntable azimuth count must be a positive integer, not 0$/,
    );
    assert.throws(
      () => viewerTurntableViewpoints({ azimuthCount: 4, elevationsDeg: [] }),
      /^RangeError: turntable plan needs at least one elevation ring$/,
    );
    assert.throws(
      () => viewerTurntableViewpoints({ azimuthCount: 4, elevationsDeg: [0], distanceFactor: 0 }),
      /^RangeError: turntable distance factor must be positive, not 0$/,
    );
  });

  test("refuses two rings that round to one label", (): void => {
    assert.throws(
      () => viewerTurntableViewpoints({ azimuthCount: 2, elevationsDeg: [10, 10.4] }),
      /^RangeError: turntable plan produces viewpoint id "az000-el010" twice; separate its elevation rings by at least one degree$/,
    );
  });
});
