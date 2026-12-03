import {
  AutoMovieEngineNavigationMesh,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Walk an alternating passage between two walls that meet opposite boundaries.
 */
export function test_engine_space_navigation_mesh_staggered_walls(): void {
  const mesh = AutoMovieEngineNavigationMesh.prepare({
    area: {
      outer: AutoMovieEngineSpace.footprintRing(rectangle(0, 0, 20, 10)),
      holes: [],
    },
    radius: 1,
    height: 2,
    obstacles: [
      { footprint: rectangle(4, 0, 6, 6) },
      { footprint: rectangle(12, 4, 14, 10) },
    ],
  });
  if (!mesh.success) throw new Error(mesh.fix);
  const expected = [
    point(2, 2), point(3, 7), point(7, 7),
    point(11, 3), point(15, 3), point(18, 8),
  ];
  for (const path of [expected, [...expected].reverse()]) {
    const route = mesh.value.route(path[0]!, path[path.length - 1]!);
    if (!route.success) throw new Error(route.fix);
    TestValidator.equals("wall clearance at every bend", route.value.waypoints, path);
  }
}

function rectangle(
  left: number,
  near: number,
  right: number,
  far: number,
): readonly IAutoMovieVector3[] {
  return [
    point(left, near),
    point(left, far),
    point(right, far),
    point(right, near),
  ];
}

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
