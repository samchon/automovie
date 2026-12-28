import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type {
  IAutoMovieMeshPlaneContour,
  IAutoMovieRecoveryIndexedMesh,
} from "../contracts";

import { cutExact } from "./cutExact";

describe("cutExact", (): void => {
  /** A closed right tetrahedron with legs of 3 mm on the axes. */
  const skin: IAutoMovieRecoveryIndexedMesh = {
    vertices: [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
  };
  function plane(z: number): IAutoMoviePlaneFrame {
    return { origin: [0, 0, z], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] };
  }
  function points(contour: IAutoMovieMeshPlaneContour): AutoMovieVector3Tuple[] {
    return contour.pts.map((point): AutoMovieVector3Tuple => point.p).sort((a, b): number => a[0] - b[0] || a[1] - b[1]);
  }

  test("closes one triangle where z = 1 crosses the three edges to the apex", (): void => {
    const contours: IAutoMovieMeshPlaneContour[] = cutExact(skin, plane(1));
    assert.equal(contours.length, 1);
    assert.equal(contours[0].closed, true);
    // Each lateral edge to (0,0,3) is crossed one third of the way up.
    const expected: AutoMovieVector3Tuple[] = [[0, 0, 1], [0, 2, 1], [2, 0, 1]];
    points(contours[0]).forEach((p: AutoMovieVector3Tuple, k: number): void =>
      p.forEach((x: number, axis: number): void => assert.ok(Math.abs(x - expected[k][axis]) <= 1e-12)));
  });

  test("keeps the apex as a one-point open contact and returns nothing above it", (): void => {
    const contact: IAutoMovieMeshPlaneContour[] = cutExact(skin, plane(3));
    assert.equal(contact.length, 1);
    assert.equal(contact[0].closed, false);
    assert.deepEqual(points(contact[0]), [[0, 0, 3]]);
    assert.deepEqual(cutExact(skin, plane(4)), []);
  });

  test("cuts by a supplied scalar chart minus its level and skips unselected faces", (): void => {
    const heights: number[] = skin.vertices.map((p: AutoMovieVector3Tuple): number => p[2]);
    assert.deepEqual(cutExact(skin, plane(0), undefined, { heights, level: 1 }), cutExact(skin, plane(1)));
    // Without the base and the slanted face, only two lateral faces cross z = 1 and leave one open chain.
    const open: IAutoMovieMeshPlaneContour[] = cutExact(skin, plane(1), (face: number): boolean => face === 1 || face === 2);
    assert.equal(open.length, 1);
    assert.equal(open[0].closed, false);
    assert.equal(open[0].pts.length, 3);
  });
});
