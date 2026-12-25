import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseStrained } from "./ILooseStrained";
import { createStrained } from "./createStrained";
import { foldMoves } from "./foldMoves";
import { readFold } from "./readFold";
import { strainFacet } from "./strainFacet";

describe("How a condition of a sheet follows its points", (): void => {
  /** Metres by which a point is moved to read a change, and the error that this leaves. */
  const [STEP, ERROR]: readonly [number, number] = [1e-6, 1e-6];
  function near(value: number, expected: number, what: string): void {
    assert.ok(Math.abs(value - expected) <= ERROR * Math.max(1, Math.abs(expected)), `${what}: ${value} is not ${expected}`);
  }
  /** The change of a number with each coordinate, by going a little to both sides. */
  function change(places: Float64Array, read: (places: Float64Array) => number): readonly number[] {
    return [...places].map((value, k) => {
      const [less, more]: readonly Float64Array[] = [places.slice(), places.slice()];
      less![k] = value - STEP;
      more![k] = value + STEP;
      return (read(more!) - read(less!)) / (2 * STEP);
    });
  }

  test("a fold tells its angle and by how much each point turns it", (): void => {
    const moves: Float64Array = new Float64Array(12).fill(7);
    const angleOf = (all: Float64Array): number => readFold(...([0, 1, 2, 3].map((k) => [...all.subarray(3 * k, 3 * k + 3)]) as [number[], number[], number[], number[]]));
    for (const corners of [
      [0, 0, 0, 1, 0, 0, 0.4, 0.7, 0, 0.6, -0.5, 0.3],
      [0.2, 0, 0.1, 0.2, 2, 0, -0.5, 0.3, 0.2, 0.7, 2.4, 0.9],
    ]) {
      const places: Float64Array = Float64Array.from(corners);
      near(foldMoves(places, 0, 1, 2, 3, moves), angleOf(places), "angle");
      for (const [k, value] of change(places, angleOf).entries()) near(moves[k]!, value, `change ${k}`);
    }
    // One triangle without an area bends nothing, whatever stood in the list.
    foldMoves(Float64Array.of(0, 0, 0, 1, 0, 0, 0.5, 0, 0, 0.5, 1, 0), 0, 1, 2, 3, moves);
    assert.ok(moves.every((value) => value === 0));
  });

  test("the strains of a triangle are the same in lists that were used before", (): void => {
    const slopes: Float64Array = Float64Array.of(-1, -1, 1, 0, 0, 1);
    const wear: Float64Array = new Float64Array(3);
    const lists: ILooseStrained = createStrained();
    const drawn: Float64Array = Float64Array.of(0, 0, 0, 1.2, 0.1, 0, 0, 0.9, 0.2);
    const { values, moves } = strainFacet(drawn, slopes, wear, 0, [0, 1, 2], lists);
    for (let row: number = 0; row < 3; ++row)
      for (const [k, value] of change(drawn, (all) => strainFacet(all, slopes, wear, 0, [0, 1, 2]).values[row]!).entries())
        near(moves[9 * row + k]!, value, `strain ${row}, change ${k}`);
    near(values[0]!, Math.sqrt(1.45) - 1, "stretch");
    // Its first thread is drawn together to a point, so it has no direction.
    const shut: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 0, 1, 0);
    assert.deepEqual(strainFacet(shut, slopes, wear, 0, [0, 1, 2], lists), strainFacet(shut, slopes, wear, 0, [0, 1, 2]));
    assert.ok(lists.moves.subarray(0, 9).every((value) => value === 0));
  });
});
