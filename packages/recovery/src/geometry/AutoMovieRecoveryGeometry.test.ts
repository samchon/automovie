import type {
  AutoMovieVector2Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../test/src/support/unit";
import { AutoMovieRecoveryGeometry } from "../index";

describe("AutoMovieRecoveryGeometry", (): void => {
  test(
    "planeFrame forms an orthonormal frame and refuses degenerate directions",
    (): void => {
      const frame: IAutoMoviePlaneFrame = AutoMovieRecoveryGeometry.planeFrame(
        [1, 2, 3],
        [0, 0, 2],
        [1, 0, 1],
      );
      const expected: IAutoMoviePlaneFrame = {
        origin: [1, 2, 3],
        n: [0, 0, 1],
        u: [0, -1, 0],
        v: [1, 0, 0],
      };
      for (const axis of ["origin", "n", "u", "v"] as const) {
        assert.equal(frame[axis].length, expected[axis].length, `arity of ${axis}`);
        assert.ok(
          expected[axis].every(
            (value: number, at: number): boolean => nclose(frame[axis][at]!, value, 0),
          ),
          `frame ${axis}`,
        );
      }
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryGeometry.planeFrame([0, 0, 0], [0, 0, 0], [1, 0, 0]),
        /Cutting plane normal is zero/,
        "a zero normal",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryGeometry.planeFrame([0, 0, 0], [0, 0, 1], [0, 0, 3]),
        /Plane reference is parallel to its normal/,
        "a parallel reference",
      );
    },
  );

  test(
    "to2 projects relative coordinates onto the in-plane axes",
    (): void => {
      const actual: AutoMovieVector2Tuple = AutoMovieRecoveryGeometry.to2(
        { origin: [1, 1, 0], n: [0, 0, 1], u: [0, -1, 0], v: [1, 0, 0] },
        [3, 0, 5],
      );
      assert.equal(actual.length, 2, "plane coordinate arity");
      assert.ok(nclose(actual[0], 1, 0) && nclose(actual[1], 2, 0), "in-plane coordinates");
    },
  );
});
