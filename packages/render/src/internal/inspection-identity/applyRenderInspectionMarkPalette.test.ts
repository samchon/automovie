import type { IAutoMovieMark } from "@automovie/interface";
import { Color, Scene } from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import { AutoMovieRenderInspectionRequest } from "../../scene/AutoMovieRenderInspectionRequest";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

test("paints flags separately from their recoloured kind as a new set is applied", () => {
  const scene = new Scene();
  const mark = (path: string, flagged: boolean): IAutoMovieMark => ({
    path, kind: "axis", label: "Axis", color: 0x00ff00, flagged, anchor: null,
    shape: { type: "segments", points: [0, 0, 0, 0, 1, 0] },
  });
  const handle = AutoMovieRenderInspection.apply({
    scene,
    request: {
      ...AutoMovieRenderInspectionRequest.parseRequest(() => undefined),
      marks: ["axis"],
      color: [{ pattern: "axis", color: 0x00ffff }],
    },
    marks: [mark("start", false), mark("middle", true), mark("end", false)],
  });
  function observedColors(): number[] {
    const colors: number[] = [];
    scene.traverse((object) => {
      if (!AutoMovieRenderThreeKind.isLineSegments2(object)) return;
      const from = object.geometry.getAttribute("instanceColorStart");
      for (let i = 0; i < from.count; i++)
        colors.push(new Color().setRGB(from.getX(i), from.getY(i), from.getZ(i)).getHex());
    });
    return colors;
  }
  try {
    assert.deepEqual(observedColors(), [0x00ffff, 0xff00ff, 0x00ffff]);
    assert.deepEqual(handle.legend, [
      { label: "Axis", color: 0x00ffff, count: 2 },
      { label: "Axis (flagged)", color: 0xff00ff, count: 1 },
    ]);
    handle.update([mark("end", true)]);
    assert.deepEqual(observedColors(), [0xff00ff]);
    assert.deepEqual(handle.legend, [{ label: "Axis (flagged)", color: 0xff00ff, count: 1 }]);
    handle.update([mark("end", false)]);
    assert.deepEqual(observedColors(), [0x00ffff]);
    assert.deepEqual(handle.legend, [{ label: "Axis", color: 0x00ffff, count: 1 }]);
  } finally {
    handle.restore();
  }
});
