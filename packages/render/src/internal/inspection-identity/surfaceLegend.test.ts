import type { IAutoMovieInspectionLegendEntry, IAutoMovieInspectionRequest } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInspectionUnderlayPlacement } from "../diagnostic-overlays/IInspectionUnderlayPlacement";
import { parseInspectionRequest } from "./parseInspectionRequest";
import { surfaceLegend } from "./surfaceLegend";
import { underlayLegend } from "./underlayLegend";

function request(entries: Record<string, string>): IAutoMovieInspectionRequest {
  const read: Map<string, string> = new Map(Object.entries(entries));
  return parseInspectionRequest((key: string): string | undefined => read.get(key));
}

test("lists front and back surface colours for a faces shade with drawn surfaces", () => {
  assert.deepEqual(surfaceLegend(request({ shade: "faces" }), 3), [
    { label: "surface front", color: 0xb0b0b0, count: 3 },
    { label: "surface back", color: 0x8b1a1a, count: 3 },
  ]);
});

test("lists no surface colours for another shade, hidden surfaces or no surface", () => {
  assert.deepEqual(surfaceLegend(request({}), 3), []);
  assert.deepEqual(surfaceLegend(request({ shade: "faces", surface: "0" }), 3), []);
  assert.deepEqual(surfaceLegend(request({ shade: "faces" }), 0), []);
});

test("names a placed underlay with its scale and turn to six significant digits", () => {
  const legend: IAutoMovieInspectionLegendEntry[] = underlayLegend(request({ underlay: "plan:0,0,4,2" }), {
    width: 4,
    depth: 2,
    centre: { x: 2, z: 1 },
    turn: Math.PI / 3,
    metresPerPixel: 0.0123456789,
  });
  assert.deepEqual(legend, [
    { label: "underlay plan at 0.0123457 m per pixel, turned 60 degrees", color: 0xffffff, count: 1 },
  ]);
});

test("lists no underlay without a requested or placed one", () => {
  const placement: IInspectionUnderlayPlacement = { width: 1, depth: 1, centre: { x: 0, z: 0 }, turn: 0, metresPerPixel: 1 };
  assert.deepEqual(underlayLegend(request({}), placement), []);
  assert.deepEqual(underlayLegend(request({ underlay: "plan:0,0,4,2" }), null), []);
});
