import { AutoMovieGeometryPolynomialRootsOperations } from "@automovie/geometry";

import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
const { quadraticRoots } = AutoMovieGeometryPolynomialRootsOperations;

export function preparePhysicalCaptureRegionRay(
  a: PhysicalPlanarPolygon.IPoint,
  r: number,
): (
  b: PhysicalPlanarPolygon.IPoint,
  v: PhysicalPlanarPolygon.IPoint,
) => PhysicalPlanarPolygon.IPoint | undefined {
  const r2: number = r * r;
  return (
    b: PhysicalPlanarPolygon.IPoint,
    v: PhysicalPlanarPolygon.IPoint,
  ): PhysicalPlanarPolygon.IPoint | undefined => {
    const qa: number = v.x * v.x + v.y * v.y;
    const qb: number = 2 * v.x * (b.x - a.x) + 2 * v.y * (b.y - a.y);
    const qc: number = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 - r2;
    const roots: readonly number[] = quadraticRoots(qa, qb, qc);
    if (roots.length === 0) return undefined;
    const l: number = Math.max(...roots);
    return { x: b.x + l * v.x, y: b.y + l * v.y };
  };
}
