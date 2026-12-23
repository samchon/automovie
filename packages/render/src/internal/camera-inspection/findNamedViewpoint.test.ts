import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import { findNamedViewpoint } from "./findNamedViewpoint";
import { upOf } from "./upOf";
import { viewerTurntableViewpoints } from "./viewerTurntableViewpoints";

test("reads a name, angles or a turntable's own id as a viewpoint", (): void => {
  assert.equal(findNamedViewpoint("side")?.azimuthDeg, 90);
  const low: IAutoMovieRenderViewerViewpoint = findNamedViewpoint("az30-el-15.5-roll90")!;
  assert.deepEqual([low.azimuthDeg, low.elevationDeg, low.rollDeg], [30, -15.5, 90]);
  for (const planned of viewerTurntableViewpoints({ azimuthCount: 4, elevationsDeg: [-20, 45] })) {
    const read: IAutoMovieRenderViewerViewpoint = findNamedViewpoint(planned.id)!;
    assert.deepEqual([read.azimuthDeg, read.elevationDeg], [planned.azimuthDeg, planned.elevationDeg]);
  }
  for (const text of ["az30", "az30-el91", "az-el", "sideways"])
    assert.equal(findNamedViewpoint(text), undefined, text);
});

test("rolls the picture's up about the line of sight", (): void => {
  // From the front, a quarter turn counter-clockwise puts the camera's up at -X.
  const { x, y, z } = upOf(findNamedViewpoint("az0-el0-roll90")!);
  assert.ok(Math.abs(x + 1) < 1e-12 && Math.abs(y) < 1e-12 && Math.abs(z) < 1e-12);
});
