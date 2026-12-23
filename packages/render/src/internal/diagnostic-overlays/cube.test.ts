import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";

import { cube } from "./cube";
import { placeInspectionCube } from "./placeInspectionCube";

test("marks a flagged wire cube at the witness", () => {
  const mark: IAutoMovieMark = cube({ x: 1, y: 2, z: 3 }, 4, 0xff0000);
  assert.equal(mark.path, "production/diagnostic/4");
  assert.equal(mark.kind, "production/diagnostic");
  assert.equal(mark.label, "production error");
  assert.equal(mark.color, 0xff0000);
  assert.equal(mark.flagged, true);
  assert.equal(mark.anchor, null);
  assert.ok(mark.shape.type === "segments");
  // Twelve edges, two ends each, all on the centre until the drawing opens them.
  assert.equal(mark.shape.points.length, 72);
  assert.deepEqual(new Set(mark.shape.points.map((value: number, index: number): number => value - (index % 3))), new Set([1]));
});

test("moves a cube mark's segments onto a new centre and leaves other shapes alone", () => {
  const mark: IAutoMovieMark = cube({ x: 0, y: 0, z: 0 }, 0, 0xff0000);
  placeInspectionCube(mark, { x: 10, y: 0, z: 0 });
  assert.ok(mark.shape.type === "segments");
  assert.deepEqual(mark.shape.points.slice(69), [10, 0, 0]);
});
