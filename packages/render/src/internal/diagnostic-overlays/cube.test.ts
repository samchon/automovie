import type { IAutoMovieMark } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cube } from "./cube";
import { placeInspectionCube } from "./placeInspectionCube";

test("marks a flagged five-centimetre wire cube at the witness", () => {
  const mark: IAutoMovieMark = cube({ x: 1, y: 2, z: 3 }, 4, 0xff0000);
  assert.equal(mark.path, "production/diagnostic/4");
  assert.equal(mark.kind, "production/diagnostic");
  assert.equal(mark.label, "production error");
  assert.equal(mark.color, 0xff0000);
  assert.equal(mark.flagged, true);
  assert.equal(mark.anchor, null);
  assert.ok(mark.shape.type === "segments");
  // Twelve edges, two corners each, every corner 2.5 cm from the centre on each axis.
  assert.equal(mark.shape.points.length, 72);
  const offsets: number[] = mark.shape.points.map((value: number, index: number): number =>
    Math.round(Math.abs(value - [1, 2, 3][index % 3]!) * 1e6),
  );
  assert.deepEqual([...new Set(offsets)], [25000]);
  // The first edge runs from the (-, -, -) corner to the (+, -, -) corner.
  assert.deepEqual(mark.shape.points.slice(0, 6), [1 - 0.025, 2 - 0.025, 3 - 0.025, 1 + 0.025, 2 - 0.025, 3 - 0.025]);
});

test("moves a cube mark's segments onto a new centre and leaves other shapes alone", () => {
  const mark: IAutoMovieMark = cube({ x: 0, y: 0, z: 0 }, 0, 0xff0000);
  placeInspectionCube(mark, { x: 10, y: 0, z: 0 });
  assert.ok(mark.shape.type === "segments");
  assert.deepEqual(mark.shape.points.slice(0, 3), [10 - 0.025, -0.025, -0.025]);
});
