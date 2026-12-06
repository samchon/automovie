import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collectRecoveryContourFaceSupport } from "./collectRecoveryContourFaceSupport";

describe("collectRecoveryContourFaceSupport", (): void => {
  test("unions unique incident faces from vertex and edge hits while ignoring missing incidences", (): void => {
    assert.deepEqual(
      collectRecoveryContourFaceSupport(
        [{ a: 5, b: 5 }, { a: 3, b: 6 }, { a: 9, b: 9 }],
        new Map([[5, new Set([0, 4])]]),
        new Map([["3,6", new Set([4, 8])]]),
        (a: number, b: number): string => `${a},${b}`,
      ),
      new Set([0, 4, 8]),
    );
  });
});
