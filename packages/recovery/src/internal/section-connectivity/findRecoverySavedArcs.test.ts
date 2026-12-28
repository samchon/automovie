import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type { IAutoMovieMeshPlaneContour } from "../contracts";

import { findRecoverySavedArcs } from "./findRecoverySavedArcs";

describe("findRecoverySavedArcs", (): void => {
  function contour(...points: AutoMovieVector3Tuple[]): IAutoMovieMeshPlaneContour {
    return { closed: false, pts: points.map((p: AutoMovieVector3Tuple, i: number) => ({ p, a: i, b: i, t: 0 })) };
  }
  function curve(...points: AutoMovieVector3Tuple[]): IAutoMovieCubicBezierCurve64 {
    return {
      type: "cubicBezier",
      name: "arc",
      closed: false,
      unit: "mm",
      phaseUnit: "mm",
      phaseIntervals: points.slice(1).map((): number => 1),
      spans: points.slice(1).map((end: AutoMovieVector3Tuple, i: number) => [points[i]!, points[i]!, end, end]),
    };
  }
  const left: AutoMovieVector3Tuple = [0, 0, 0],
    right: AutoMovieVector3Tuple = [4, 0, 0];

  test("finds a curve in either direction and gives the points in its direction", (): void => {
    const [found] = findRecoverySavedArcs([contour(left, [1, 1, 0], right)], [curve(right, left)]);
    assert.equal(found?.ordinal, 0);
    assert.deepEqual(found?.points.map(({ p }) => p), [right, [1, 1, 0], left]);
  });

  test("tells two curves with the same ends apart by their course", (): void => {
    const upper: AutoMovieVector3Tuple = [2, 2, 0],
      lower: AutoMovieVector3Tuple = [2, -2, 0];
    const found = findRecoverySavedArcs(
      [contour(left, upper, right), contour(left, lower, right)],
      [curve(left, lower, right), curve(left, upper, right)],
    );
    assert.deepEqual(found.map((arc) => arc?.ordinal), [1, 0]);
  });

  test("finds nothing for closed contours, contacts and foreign ends", (): void => {
    assert.deepEqual(
      findRecoverySavedArcs(
        [{ ...contour(left, right), closed: true }, contour(left), contour(left, [3, 0, 0])],
        [curve(left, right)],
      ),
      [null, null, null],
    );
  });
});
