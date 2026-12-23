import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RecoveryTensorSide } from "./RecoveryTensorSide";

describe("RecoveryTensorSide", (): void => {
  test("numbers the sides counterclockwise from the bottom", (): void => {
    const walked: [number, number][][] = RecoveryTensorSide.ALL.map((side) =>
      (RecoveryTensorSide.walk(side) === 1 ? [0, 1] : [1, 0]).map((phase: number): [number, number] =>
        RecoveryTensorSide.point(side, phase),
      ),
    );
    assert.deepEqual(walked, [
      [[0, 0], [1, 0]],
      [[1, 0], [1, 1]],
      [[1, 1], [0, 1]],
      [[0, 1], [0, 0]],
    ]);
  });

  test("finds the controls of a side where the side lies, in any net", (): void => {
    for (const [columns, rows] of [[4, 4], [7, 4], [3, 6]] as const) {
      const seen: Set<number> = new Set(RecoveryTensorSide.interior(columns, rows));
      assert.equal(seen.size, (columns - 2) * (rows - 2));
      for (const side of RecoveryTensorSide.ALL) {
        const count: number = RecoveryTensorSide.axis(side) === 0 ? columns : rows;
        for (let k: number = 0; k < count; k++) {
          const index: number = RecoveryTensorSide.control(side, columns, rows, k);
          assert.deepEqual(
            [(index % columns) / (columns - 1), Math.floor(index / columns) / (rows - 1)],
            RecoveryTensorSide.point(side, k / (count - 1)),
          );
          seen.add(index);
        }
      }
      assert.equal(seen.size, columns * rows);
    }
  });

  test("returns the side it was asked about from its axis, line and bound", (): void => {
    for (const side of RecoveryTensorSide.ALL) {
      const line: 0 | 1 = RecoveryTensorSide.line(side);
      assert.equal(RecoveryTensorSide.at(RecoveryTensorSide.axis(side), line), side);
      assert.equal([0, 1, 0, 1][RecoveryTensorSide.bound(side)], line);
    }
  });

  test("mirrors every place of a side and returns after two mirrors", (): void => {
    for (const side of RecoveryTensorSide.ALL) {
      const source: RecoveryTensorSide.IInterval = { side, start: 0.25, end: 1 };
      const mirrored: RecoveryTensorSide.IInterval = RecoveryTensorSide.mirror(source);
      // The mirrored net stores the same curve, so equal phases name the same curve point.
      assert.deepEqual(RecoveryTensorSide.mirror(mirrored), source);
      const sideways: boolean = RecoveryTensorSide.axis(side) === 1;
      assert.equal(mirrored.side === side, !sideways);
      assert.equal(mirrored.start < mirrored.end, sideways);
    }
  });
});
