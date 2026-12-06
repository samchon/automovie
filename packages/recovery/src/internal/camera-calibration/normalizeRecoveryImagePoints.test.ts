import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { normalizeRecoveryImagePoints } from "./normalizeRecoveryImagePoints";

test(
  "normalizeImagePoints centers and scales the square and refuses degenerate populations",
  (): void => {
    const result: ReturnType<typeof normalizeRecoveryImagePoints> =
      normalizeRecoveryImagePoints([
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ]);
    assert.ok(
      result.points.every(
        (point: readonly [number, number]): boolean =>
          nclose(Math.abs(point[0]), 1, 1e-15) &&
          nclose(Math.abs(point[1]), 1, 1e-15),
      ) &&
        result.transform.every((value: number, i: number): boolean =>
          nclose(value, [1, 0, -1, 0, 1, -1, 0, 0, 1][i]!, 1e-15),
        ),
      "the normalized square",
    );
    assert.throws(
      (): unknown =>
        normalizeRecoveryImagePoints([
          [3, 3],
          [3, 3],
        ]),
      /coincident or unrepresentable normalization/,
      "coincident points",
    );
    assert.throws(
      (): unknown =>
        normalizeRecoveryImagePoints([]),
      /empty point population/,
      "no point",
    );
  },
);
