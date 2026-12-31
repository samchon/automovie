import type { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";

import type { IClearanceConvex } from "../clearance/IClearanceConvex";

const FACET_STARTS: Int32Array = Int32Array.of(0, 3, 6);
const FACET_LOOPS: Int32Array = Int32Array.of(0, 1, 2, 0, 2, 1);
const FACET_SIDES: Int32Array = Int32Array.of(0, 1, 0, 1, 0, 1);

/** What a triangle is called where a solid has a name. Only its corners count. */
const TRIANGLE = {
  kind: "sphere",
  id: "facet",
  material: "",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  radius: 0,
} as const;

/** One mutable triangle for successive distance queries in a sweep. */
export function createFacetSolid(): IClearanceConvex & {
  readonly corners: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle;
} {
  const triSlab: Float64Array = new Float64Array(71);
  const triCore: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapTriangle = {
    count: 3,
    vertices: triSlab.subarray(0, 9),
    faces: triSlab.subarray(9, 17),
    starts: FACET_STARTS,
    loops: FACET_LOOPS,
    edges: triSlab.subarray(17, 62),
    sides: FACET_SIDES,
    radius: 0,
    disc: null,
    centre: triSlab.subarray(62, 65),
    reach: 0,
    axis: triSlab.subarray(65, 71),
    girth: 0,
    tolerance: 0,
  };
  return {
    type: "convex",
    solid: TRIANGLE,
    corners: triCore,
    spread: 0,
  };
}
