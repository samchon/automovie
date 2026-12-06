import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanPolygonPosition } from "./readHumanPolygonPosition";

describe("readHumanPolygonPosition", (): void => {
  test("reads the indexed vertex's three coordinates in their stored units", (): void => {
    const context = { positions: [0, 1, 2, -3.5, 4.25, 1e3], indices: [] };
    assert.deepEqual(readHumanPolygonPosition(context, 0), [0, 1, 2]);
    assert.deepEqual(readHumanPolygonPosition(context, 1), [-3.5, 4.25, 1e3]);
  });

  test("returns a new tuple the caller may change without touching the buffer", (): void => {
    const context = { positions: [1, 2, 3], indices: [] };
    const read: [number, number, number] = readHumanPolygonPosition(context, 0);
    read[0] = 9;
    assert.deepEqual(context.positions, [1, 2, 3]);
  });
});
