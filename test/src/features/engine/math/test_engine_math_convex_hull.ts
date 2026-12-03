import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieHullEdge,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/predicates";

/**
 * Planar hull construction and point queries on the XZ plane.
 *
 * Scenarios:
 *
 * 1. The square (0,0) (2,0) (2,2) (0,2) with the interior point (1,1) has four
 *    hull vertices; duplicates collapse ((0,0) twice and (1,0) gives two);
 *    three collinear points give two; one point gives one; none gives none; the
 *    equal-x column (0,2) (0,0) with (2,1) gives three.
 * 2. `pointInHull`: (1,1) is inside the square, (3,1) is outside, and a two-vertex
 *    hull encloses nothing.
 * 3. `pointHullDistance`: 0 inside, 1 for (3,1) beside the square, 3 for (3,0)
 *    from a one-vertex hull, 1 for (1,1) from the segment hull (0,0)-(2,0),
 *    Infinity for the empty hull.
 * 4. `nearestHullEdge` of (3,1) on the square has distance 1; of (3,0) on a
 *    one-vertex hull has distance 3 and a collapsed edge; of any point on an
 *    empty hull is refused.
 * 5. `closestPointOnSegmentXZ` on (0,0)-(2,0): (-1,0) clamps to (0,0), (1,1)
 *    projects to (1,0), (3,0) clamps to (2,0); a zero-length segment gives its
 *    own point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers XZ hull degeneracy, containment, distances and edge or segment projections.
 * @evidence contracts/development/testing.md#behavioral-verification Passes planar XYZ fixtures directly to the hull and query functions, including the refused nearest-edge call on an empty hull.
 * @evidence contracts/development/testing.md#independent-expectations The square, duplicates, single point and collinear data have geometric vertex counts. Their axis-aligned edges give literal containment and distances. Segments clamp before or after their endpoints and collapse onto one point.
 */
export function test_engine_math_convex_hull(): void {
  function v(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }
  const hull = AutoMovieEngineMath.prepareConvexHull2D();
  const square: IAutoMovieVector3[] = hull([
    v(0, 0),
    v(2, 0),
    v(2, 2),
    v(0, 2),
    v(1, 1),
  ]);
  TestValidator.equals("square", square.length, 4);
  TestValidator.equals(
    "duplicates",
    hull([v(0, 0), v(0, 0), v(1, 0)]).length,
    2,
  );
  TestValidator.equals(
    "collinear",
    hull([v(0, 0), v(1, 0), v(2, 0)]).length,
    2,
  );
  TestValidator.equals(
    "single",
    hull([v(5, 5)]).length,
    1,
  );
  TestValidator.equals("empty", hull([]).length, 0);
  TestValidator.equals(
    "equal x",
    hull([v(0, 2), v(0, 0), v(2, 1)]).length,
    3,
  );

  const contains = AutoMovieEngineMath.preparePointInHull(square);
  TestValidator.equals(
    "inside",
    contains(v(1, 1)),
    true,
  );
  TestValidator.equals(
    "outside",
    contains(v(3, 1)),
    false,
  );
  TestValidator.equals(
    "segment hull",
    AutoMovieEngineMath.preparePointInHull(hull([v(0, 0), v(1, 0)]))(
      v(0, 0),
    ),
    false,
  );

  const distance = AutoMovieEngineMath.preparePointHullDistance(square);
  TestValidator.equals(
    "distance inside",
    distance(v(1, 1)),
    0,
  );
  TestValidator.equals(
    "distance beside",
    distance(v(3, 1)),
    1,
  );
  TestValidator.equals(
    "distance to vertex",
    AutoMovieEngineMath.preparePointHullDistance([v(0, 0)])(v(3, 0)),
    3,
  );
  TestValidator.equals(
    "distance to nothing",
    AutoMovieEngineMath.preparePointHullDistance([])(v(0, 0)),
    Infinity,
  );
  TestValidator.equals(
    "distance to segment",
    AutoMovieEngineMath.preparePointHullDistance([v(0, 0), v(2, 0)])(v(1, 1)),
    1,
  );

  const edge: IAutoMovieHullEdge = AutoMovieEngineMath.prepareNearestHullEdge(square)(v(3, 1));
  TestValidator.equals("nearest edge distance", edge.distance, 1);
  const single: IAutoMovieHullEdge = AutoMovieEngineMath.prepareNearestHullEdge([v(0, 0)])(v(3, 0));
  TestValidator.equals("single vertex distance", single.distance, 3);
  TestValidator.equals("collapsed edge", single.start, single.end);
  TestValidator.predicate(
    "empty hull",
    throwsError(
      () => AutoMovieEngineMath.prepareNearestHullEdge([])(v(0, 0)),
      ["nonempty hull"],
    ),
  );

  const project = AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
    v(0, 0),
    v(2, 0),
  );
  TestValidator.equals(
    "clamp before",
    project(v(-1, 0)),
    v(0, 0),
  );
  TestValidator.equals(
    "project",
    project(v(1, 1)),
    v(1, 0),
  );
  TestValidator.equals(
    "clamp after",
    project(v(3, 0)),
    v(2, 0),
  );
  TestValidator.equals(
    "zero length",
    AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(v(5, 5), v(5, 5))(
      v(1, 1),
    ),
    v(5, 5),
  );
}
