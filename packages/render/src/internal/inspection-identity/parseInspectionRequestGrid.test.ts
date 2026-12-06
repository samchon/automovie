import type { IAutoMovieInspectionGrid } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IFloorText } from "./IFloorText";
import { parseInspectionRequestFloor } from "./parseInspectionRequestFloor";
import { parseInspectionRequestGrid } from "./parseInspectionRequestGrid";

test("reads floor corners and the admitted options once each", () => {
  const read: IFloorText | null = parseInspectionRequestFloor("-1,0,2,3@step=0.5@ y =1", ["step", "y"]);
  assert.ok(read !== null);
  assert.deepEqual([read.min, read.max, [...read.options]], [{ x: -1, z: 0 }, { x: 2, z: 3 }, [["step", 0.5], ["y", 1]]]);
});

test("reads no floor from other than four numbers, unknown or repeated options", () => {
  assert.equal(parseInspectionRequestFloor("0,0,1", []), null);
  assert.equal(parseInspectionRequestFloor("0,0,1,x", []), null);
  assert.equal(parseInspectionRequestFloor("0,0,1,1@tilt=1", ["y"]), null);
  assert.equal(parseInspectionRequestFloor("0,0,1,1@y=1@y=2", ["y"]), null);
  assert.equal(parseInspectionRequestFloor("0,0,1,1@y", ["y"]), null);
});

test("reads a grid with a one-metre step and a ground floor by default", () => {
  const grid: IAutoMovieInspectionGrid | null = parseInspectionRequestGrid("0,0,10,5");
  assert.deepEqual(grid, { min: { x: 0, z: 0 }, max: { x: 10, z: 5 }, y: 0, step: 1 });
  assert.deepEqual(parseInspectionRequestGrid("0,0,1,1@step=0.25@y=2"), { min: { x: 0, z: 0 }, max: { x: 1, z: 1 }, y: 2, step: 0.25 });
  assert.equal(parseInspectionRequestGrid(null), null);
});

test("refuses an inverted grid, a non-positive step and more than 1000 steps per axis", () => {
  for (const text of ["1,0,0,1", "0,1,1,0", "0,0,1,1@step=0", "0,0,1001,1", "0,0,10,10@step=0.001", "0,0,1,1@tilt=2"])
    assert.throws(() => parseInspectionRequestGrid(text), { message: `Inspection grid "${text}" is not x0,z0,x1,z1 in metres with x0 < x1 and z0 < z1, optional @step= a positive spacing of at most 1000 steps along each axis and @y= the floor height` });
  assert.deepEqual(parseInspectionRequestGrid("0,0,1000,1")?.max, { x: 1000, z: 1 });
});
