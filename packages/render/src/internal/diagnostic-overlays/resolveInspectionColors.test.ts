import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";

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

test("keeps the first legend entry of a kind and lists the others in its text", () => {
  const first = mark("curve", 0x00ff00, "Curve");
  const red = mark("curve", 0xff0000, "Curve");
  assert.deepEqual([...resolveInspectionColors({
    marks: [first, red, mark("curve", 0x00ff00, "Guide"), red], reserved: [], recolor: [],
  })], [["curve", { label: 'Curve (also asked as "Curve" #ff0000, "Guide" #00ff00)', color: 0x00ff00 }]]);
});

test("names whose colour a kind shares, of another kind or of a reserved use", () => {
  assert.deepEqual([...resolveInspectionColors({
    marks: [mark("joint", 0x0000ff), mark("contact", 0x00ff00), mark("path", 0xffffff)],
    reserved: [{ use: "the flag", color: 0xff00ff }],
    recolor: [{ pattern: "contact", color: 0x0000ff }, { pattern: "path", color: 0xff00ff }],
  }).values()].map(({ label }) => label),
  ["joint", 'contact (same colour as "joint")', "path (same colour as the flag)"]);
});
