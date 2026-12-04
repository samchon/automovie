import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryGeometry } from "../index";

describe("AutoMovieRecoveryGeometry", (): void => {
  test(
    "cross uses right-handed orientation and reverses sign with argument order",
    (): void => {
      const cases: readonly [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ][] = [
        [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
        [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
        [[1, 2, 3], [4, 5, 6], [-3, 6, -3]],
      ];
      for (const [left, right, expected] of cases) {
        const actual: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.cross(
          left,
          right,
        );
        assert.equal(actual.length, expected.length, "cross product arity");
        assert.ok(
          expected.every(
            (value: number, axis: number): boolean => nclose(actual[axis]!, value, 0),
          ),
          `cross product of ${left} and ${right}`,
        );
      }
    },
  );

  test(
    "dist measures Euclidean distance in either argument order",
    (): void => {
      const first: AutoMovieVector3Tuple = [1, 1, 1];
      const second: AutoMovieVector3Tuple = [4, 5, 1];
      assert.ok(nclose(AutoMovieRecoveryGeometry.dist(first, second), 5, 0), "distance");
      assert.ok(
        nclose(AutoMovieRecoveryGeometry.dist(second, first), 5, 0),
        "reverse distance",
      );
    },
  );

  test(
    "dot sums axis products and vanishes for perpendicular vectors",
    (): void => {
      assert.ok(
        nclose(AutoMovieRecoveryGeometry.dot([1, 2, 3], [4, 5, 6]), 32, 0),
        "the sum of axis products",
      );
      assert.ok(
        nclose(AutoMovieRecoveryGeometry.dot([1, 0, 0], [0, 0, 1]), 0, 0),
        "perpendicular vectors",
      );
    },
  );

  test("len returns Euclidean length including zero", (): void => {
    assert.ok(
      nclose(AutoMovieRecoveryGeometry.len([3, 4, 12]), 13, 0),
      "length of a nonzero vector",
    );
    assert.ok(nclose(AutoMovieRecoveryGeometry.len([0, 0, 0]), 0, 0), "zero length");
  });

  test("mul scales every axis including zero scale", (): void => {
    const source: AutoMovieVector3Tuple = [1, -2, 3];
    const cases: readonly [number, AutoMovieVector3Tuple][] = [
      [2, [2, -4, 6]],
      [0, [0, 0, 0]],
    ];
    for (const [scale, expected] of cases) {
      const actual: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.mul(
        source,
        scale,
      );
      assert.equal(actual.length, expected.length, "scaled vector arity");
      assert.ok(
        expected.every(
          (value: number, axis: number): boolean => nclose(actual[axis]!, value, 0),
        ),
        `scaling the vector by ${scale}`,
      );
    }
  });

  test("norm produces a unit direction and preserves zero", (): void => {
    const unit: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.norm([0, 3, 4]);
    assert.equal(unit.length, 3, "unit vector arity");
    assert.ok(
      nclose(unit[0], 0, 0) &&
        nclose(unit[1], 0.6, 1e-15) &&
        nclose(unit[2], 0.8, 1e-15),
      "a unit vector",
    );
    const zero: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.norm([0, 0, 0]);
    assert.equal(zero.length, 3, "zero vector arity");
    assert.ok(
      zero.every((component: number): boolean => nclose(component, 0, 0)),
      "the zero vector",
    );
  });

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
    "signedArea preserves signed contour area at large translations",
    (): void => {
      for (const offset of [0, 1e8, 1e12]) {
        const square: AutoMovieVector2Tuple[] = [
          [offset, offset],
          [offset + 1, offset],
          [offset + 1, offset + 1],
          [offset, offset + 1],
        ];
        assert.ok(
          nclose(AutoMovieRecoveryGeometry.signedArea(square), 1, 0) &&
            nclose(AutoMovieRecoveryGeometry.signedArea([...square].reverse()), -1, 0),
          `contour winding at ${offset}`,
        );
      }

      assert.ok(
        nclose(
          AutoMovieRecoveryGeometry.signedArea([
            [0, 0],
            [4, 0],
            [0, 3],
          ]),
          6,
          0,
        ),
        "triangle area",
      );
      assert.ok(
        nclose(
          AutoMovieRecoveryGeometry.signedArea([
            [0, 0],
            [1, 1],
          ]),
          0,
          0,
        ),
        "short contour area",
      );
    },
  );

  test("sub returns the ordered coordinate difference", (): void => {
    const actual: AutoMovieVector3Tuple = AutoMovieRecoveryGeometry.sub(
      [4, 5, 1],
      [1, 1, 1],
    );
    assert.equal(actual.length, 3, "difference arity");
    assert.ok(
      nclose(actual[0], 3, 0) && nclose(actual[1], 4, 0) && nclose(actual[2], 0, 0),
      "ordered difference",
    );
  });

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
