import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readFormationCycleMatrix } from "./readFormationCycleMatrix";

/**
 * A table of `parts` parts and `samples` samples whose entry names its own
 * address: part, row, column and sample as decimal digits.
 */
function table(parts: number, samples: number): Float32Array {
  const out: Float32Array = new Float32Array(parts * 3 * samples * 4);
  for (let part: number = 0; part < parts; ++part)
    for (let row: number = 0; row < 3; ++row)
      for (let sample: number = 0; sample < samples; ++sample)
        for (let column: number = 0; column < 4; ++column)
          out[(part * 3 + row) * samples * 4 + sample * 4 + column] = part * 1000 + row * 100 + column * 10 + sample;
  return out;
}

/** Row-major 3 by 4 rows of a matrix. */
function rows(matrix: THREE.Matrix4): number[][] {
  const e: number[] = matrix.elements;
  return [0, 1, 2, 3].map((row: number): number[] => [e[row]!, e[4 + row]!, e[8 + row]!, e[12 + row]!]);
}

describe("readFormationCycleMatrix", (): void => {
  test("reads one part's three rows at a sample and closes the bottom row", (): void => {
    const matrix: THREE.Matrix4 = readFormationCycleMatrix({ matrices: table(2, 3), part: 1, samples: 3, sample: 2 });
    assert.deepEqual(rows(matrix), [
      [1002, 1012, 1022, 1032],
      [1102, 1112, 1122, 1132],
      [1202, 1212, 1222, 1232],
      [0, 0, 0, 1],
    ]);
  });

  test("mixes two samples linearly by the blend share", (): void => {
    const matrix: THREE.Matrix4 = readFormationCycleMatrix({
      matrices: table(1, 4),
      part: 0,
      samples: 4,
      sample: 3,
      blend: { second: 0, share: 0.25 },
    });
    assert.deepEqual(rows(matrix)[1], [100 + 3 * 0.75, 110 + 3 * 0.75, 120 + 3 * 0.75, 130 + 3 * 0.75]);
    assert.deepEqual(rows(matrix)[3], [0, 0, 0, 1]);
  });
});
