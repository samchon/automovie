import type { IAutoMovieMark } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { legendInspectionMarks } from "./legendInspectionMarks";

function mark(kind: string, flagged: boolean): IAutoMovieMark {
  return {
    path: kind + "/glyph",
    kind,
    label: "unused default",
    color: 0x123456,
    shape: { type: "points", points: [0, 0, 0] },
    flagged,
    anchor: null,
  };
}

test("counts each kind's flagged and ordinary marks in their first drawn order", () => {
  const kinds = new Map([
    ["unused", { label: "Outside the frame", color: 0xffffff }],
    ["guide", { label: "Guide", color: 0x00ff00 }],
    ["contact", { label: "Contact", color: 0xff0000 }],
    ["axis", { label: "Axis", color: 0x00ffff }],
  ]);
  const drawn = [mark("axis", true), mark("guide", false), mark("axis", false), mark("contact", true), mark("axis", false)];
  assert.deepEqual(legendInspectionMarks(drawn, kinds), [
    { label: "Axis", color: 0x00ffff, count: 2 },
    { label: "Axis (flagged)", color: 0xff00ff, count: 1 },
    { label: "Guide", color: 0x00ff00, count: 1 },
    { label: "Contact (flagged)", color: 0xff00ff, count: 1 },
  ]);
  assert.deepEqual(legendInspectionMarks([], kinds), []);
});
