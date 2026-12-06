import type { IAutoMovieSimplexAtom } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateRecoveryMapMetricRow } from "./validateRecoveryMapMetricRow";

test("admits exactly indexed sparse data, including the first and last columns and empty rows", (): void => {
  assert.doesNotThrow(() => validateRecoveryMapMetricRow(
    { indices: [0, 2], values: [0, -1], offset: -1 / 2 }, 3,
  ));
  assert.doesNotThrow(() => validateRecoveryMapMetricRow(
    { indices: [], values: [], offset: 0 }, 1,
  ));
});

test("reports mismatched storage separately from unordered or out-of-range addresses", (): void => {
  const cases: readonly [IAutoMovieSimplexAtom, number, RegExp][] = [
    [{ indices: [0, 1], values: [1], offset: 0 }, 3, /matching metric row ownership/],
    [{ indices: [], values: [], offset: 0 }, 0, /matching metric row ownership/],
    ...[[1, 1], [2, 0], [3], [-1]].map((indices): [IAutoMovieSimplexAtom, number, RegExp] => [
      { indices, values: indices.map(() => 1), offset: 0 }, 3, /ordered physical metric row/,
    ]),
  ];
  for (const [row, width, reason] of cases)
    assert.throws(() => validateRecoveryMapMetricRow(row, width), reason);
});
