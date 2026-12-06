import type { IAutoMovieMark } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveInspectionColors } from "./resolveInspectionColors";

function mark(kind: string, color: number, label = kind): IAutoMovieMark {
  return {
    path: kind + "/probe",
    kind,
    label,
    color,
    shape: { type: "points", points: [0, 0, 0] },
    flagged: false,
    anchor: null,
  };
}

test("uses the final matching recolour and keeps first appearance order without mutating input marks", () => {
  const end = mark("curve/end", 0xff0000, "End");
  const start = mark("curve/start", 0x00ff00, "Start");
  const touch = mark("contact", 0x0000ff, "Contact");
  const marks = [end, touch, start, structuredClone(end)];
  const before = structuredClone(marks);
  const colors = resolveInspectionColors({
    marks,
    reserved: [],
    recolor: [
      { pattern: "curve/**", color: 0xffff00 },
      { pattern: "curve/end", color: 0x00ffff },
    ],
  });
  assert.deepEqual([...colors], [
    ["curve/end", { label: "End", color: 0x00ffff }],
    ["contact", { label: "Contact", color: 0x0000ff }],
    ["curve/start", { label: "Start", color: 0xffff00 }],
  ]);
  assert.deepEqual(marks, before);
});

test("refuses inconsistent producer colours or labels even when a recolour matches", () => {
  const first = mark("curve", 0x00ff00, "Curve");
  for (const other of [mark("curve", 0xff0000, "Curve"), mark("curve", 0x00ff00, "Guide")])
    assert.throws(
      () => resolveInspectionColors({
        marks: [first, other], reserved: [], recolor: [{ pattern: "curve", color: 0xff0000 }],
      }),
      /Mark kind curve is given two legend entries/,
    );
});

test("checks collisions between final kind colours and reserved uses with both owners named", () => {
  assert.throws(
    () => resolveInspectionColors({
      marks: [mark("joint", 0x0000ff), mark("contact", 0x00ff00)],
      reserved: [],
      recolor: [{ pattern: "contact", color: 0x0000ff }],
    }),
    /Mark kind contact and mark kind joint share the colour #0000ff/,
  );
  assert.throws(
    () => resolveInspectionColors({
      marks: [mark("joint", 0x00ff00)],
      reserved: [{ use: "the flag", color: 0xff00ff }],
      recolor: [{ pattern: "joint", color: 0xff00ff }],
    }),
    /Mark kind joint and the flag share the colour #ff00ff/,
  );
});
