import * as THREE from "three";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { FOUR_PI } from "./FOUR_PI";
import { readCollisionRayWinding } from "./readCollisionRayWinding";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { ITriangleAngle } from "./ITriangleAngle";
import { prepareTriangleAngle } from "./prepareTriangleAngle";

/**
 * Signed distance to a closed drawn surface. An exact directed cycle can
 * substitute its integer ray degree for the generalized winding sum. The
 * original nearest projection, triangle order and joint attribution apply to
 * both classifications.
 */
export function closedDistance(
  surface: AutoMovieRenderInspectionGeometry.ISurface,
  point: THREE.Vector3,
): ICollisionDepth {
  const degree: number | undefined = readCollisionRayWinding(
    surface,
    point,
  );
  const angle: ITriangleAngle | undefined =
    degree === undefined ? prepareTriangleAngle(point) : undefined;
  const triangle: THREE.Triangle = new THREE.Triangle();
  const closest: THREE.Vector3 = new THREE.Vector3();
  let solidAngle: number = 0;
  let nearest: number = Infinity;
  let owner: number = -1;
  const { triangles, values } = surface;
  for (let i: number = 0; i < triangles.length; i += 3) {
    const pa: THREE.Vector3 = values[triangles[i]!]!;
    const pb: THREE.Vector3 = values[triangles[i + 1]!]!;
    const pc: THREE.Vector3 = values[triangles[i + 2]!]!;
    if (angle !== undefined) solidAngle += angle(pa, pb, pc);
    triangle.set(pa, pb, pc);
    const gap: number = triangle
      .closestPointToPoint(point, closest)
      .distanceTo(point);
    if (gap < nearest) {
      nearest = gap;
      owner = triangles[i]!;
    }
  }
  let inside: boolean;
  if (
    degree !== undefined &&
    nearest > surface.error &&
    // Infinity: no triangle was measured, so there is no winding to read.
    nearest !== Infinity
  )
    inside = Math.abs(degree) > 0.5;
  else {
    // Near a surface retain the original floating winding, including the
    // sign of a zero-distance witness. The nearest projection is already done.
    if (angle === undefined) {
      const nearAngle: ITriangleAngle = prepareTriangleAngle(point);
      for (let i: number = 0; i < triangles.length; i += 3)
        solidAngle += nearAngle(
          values[triangles[i]!]!,
          values[triangles[i + 1]!]!,
          values[triangles[i + 2]!]!,
        );
    }
    inside =
      Math.abs(solidAngle / FOUR_PI) > 0.5;
  }
  const joint: string | undefined =
    owner < 0 ? undefined : surface.label?.(owner);
  return {
    separation: inside ? -nearest : nearest,
    ...(joint === undefined ? {} : { joint }),
  };
}
