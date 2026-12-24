import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeshPlaneContour, IAutoMoviePlaneFrame, IAutoMovieRecoveryIndexedMesh } from "@automovie/interface";

import { prepareCutExact } from "../mesh-observations/prepareCutExact";
import { findRecoverySourceOrientation } from "./findRecoverySourceOrientation";

describe("findRecoverySourceOrientation", (): void => {
  /** A closed right tetrahedron with outward faces and legs of 3 mm. */
  const skin: IAutoMovieRecoveryIndexedMesh = {
    vertices: [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
  };
  const inward: IAutoMovieRecoveryIndexedMesh = {
    ...skin,
    triangles: skin.triangles.map(([a, b, c]): [number, number, number] => [a, c, b]),
  };
  const plane: IAutoMoviePlaneFrame = { origin: [0, 0, 1], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] };
  const contour: IAutoMovieMeshPlaneContour = prepareCutExact(skin, skin.vertices.map(([, , z]): number => z))(plane, 1)[0];
  const reversed: IAutoMovieMeshPlaneContour = { ...contour, pts: [...contour.pts].reverse() };

  test("classifies a material contour independently of its traversal direction", (): void => {
    const classify = findRecoverySourceOrientation(skin);
    const sign: number = classify(plane, contour);
    assert.equal(Math.abs(sign), 1);
    assert.equal(classify(plane, reversed), sign);
  });

  test("derives the same material side from either face winding by signed volume, and flips when forced", (): void => {
    const sign: number = findRecoverySourceOrientation(skin)(plane, contour);
    assert.equal(findRecoverySourceOrientation(inward)(plane, contour), sign);
    assert.equal(findRecoverySourceOrientation(skin, 1)(plane, contour), sign);
    assert.equal(findRecoverySourceOrientation(skin, -1)(plane, contour), -sign);
  });

  test("refuses a zero-volume source and an open arc", (): void => {
    const sheet: IAutoMovieRecoveryIndexedMesh = { vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], triangles: [[0, 1, 2]], canon: Int32Array.of(0, 1, 2) };
    assert.throws(() => findRecoverySourceOrientation(sheet), /zero signed volume/u);
    assert.throws(() => findRecoverySourceOrientation(skin)(plane, { ...contour, closed: false }), /open arc/u);
  });
});
