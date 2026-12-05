import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieSceneCollision, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { FOUR_PI } from "./FOUR_PI";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import { readCollisionRayWinding } from "./readCollisionRayWinding";
import { readCrossingCollisionTriangles } from "./readCrossingCollisionTriangles";
import type { IFindCollisionWitnessProps } from "./IFindCollisionWitnessProps";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { IDeepestPoint } from "./IDeepestPoint";
import { spendTriangles } from "./spendTriangles";

/**
 * Memoize each part's solid: an exact displayed shape or a closed drawn
 * surface, an incomplete outcome when the part bounds no solid, or exhausted
 * work when its surface exceeds the vertex allowance.
 */
export function prepareCollisionSolidLookup(
  parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>,
  surfaces: AutoMovieRenderInspectionGeometry.IResult["surfaces"],
): IFindCollisionWitnessProps["solidOf"] {
  // Each evaluated layer and placement owns its memo, including misses.
  const cache: Map<string, CollisionSolidResult> = new Map();
  return (id: string): CollisionSolidResult => {
    const previous: CollisionSolidResult | undefined = cache.get(id);
    if (previous !== undefined) return previous;
    const result: CollisionSolidResult = prepareCollisionSolid(parts.get(id), surfaces.get(id));
    cache.set(id, result);
    return result;
  };
}

function prepareCollisionSolid(
  part: IAutoMovieSceneCollision.IPart | undefined,
  surface: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
): CollisionSolidResult {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] | undefined = part?.geometry;
  if (geometry?.kind === "shape" && geometry.basis === "displayed") {
    const distance: (a: IAutoMovieVector3, b: IAutoMovieVector3) => number =
      AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(geometry.collider.shape)(
        geometry.collider.pose,
      );
    return {
      success: true,
      solid: {
        bounds: null,
        error: 0,
        cost: 0,
        distance: (point: THREE.Vector3): ICollisionDepth => ({
          separation: distance(point, point),
        }),
        deepest: (a: THREE.Vector3, b: THREE.Vector3, limit: number) =>
          convexDeepest(distance, a, b, limit),
      },
    };
  }
  if (surface === undefined || surface.owns !== undefined)
    return { success: false, type: "incomplete" };
  const posed: CollisionSurfaceRead = surface.read();
  if (!posed.success) return posed;
  if (!posed.surface.closed) return { success: false, type: "incomplete" };
  const native: AutoMovieRenderInspectionGeometry.ISurface = posed.surface;
  return {
    success: true,
    solid: {
      bounds: native.bounds,
      error: native.error,
      cost: native.triangles.length / 3,
      distance: (point: THREE.Vector3): ICollisionDepth =>
        closedDistance(native, point),
      deepest: (
        a: THREE.Vector3,
        b: THREE.Vector3,
        limit: number,
        budget: ICollisionWitnessBudget,
      ): IEdgeQueryResult => closedDeepest(native, a, b, -limit, budget),
    },
  };
}

/**
 * The deepest point of a segment inside a convex solid. The Engine reads the
 * segment's least signed distance first; along a segment the signed distance to
 * a convex solid is convex, so a bracketing search locates the point, to
 * `DEEPEST` along the segment: the depth there differs from the deepest by at
 * most that much, since a signed distance changes no faster than the point
 * moves.
 */
function convexDeepest(
  distance: (a: IAutoMovieVector3, b: IAutoMovieVector3) => number,
  a: THREE.Vector3,
  b: THREE.Vector3,
  limit: number,
): IDeepestPoint | null {
  if (distance(a, b) >= limit) return null;
  function at(t: number): THREE.Vector3 {
    return new THREE.Vector3().lerpVectors(a, b, t);
  }
  function value(t: number): number {
    const point: THREE.Vector3 = at(t);
    return distance(point, point);
  }
  const span: number = a.distanceTo(b);
  let low: number = 0;
  let high: number = 1;
  while ((high - low) * span > DEEPEST) {
    const left: number = low + (high - low) / 3;
    const right: number = high - (high - low) / 3;
    if (value(left) <= value(right)) high = right;
    else low = left;
  }
  const point: THREE.Vector3 = at((low + high) / 2);
  return { point, separation: distance(point, point) };
}

/**
 * The deepest point of a segment inside a closed drawn surface. The segment
 * changes side only where it crosses a triangle, so the middle of each span
 * between consecutive crossings is tested for containment and depth.
 */
function closedDeepest(
  surface: AutoMovieRenderInspectionGeometry.ISurface,
  a: THREE.Vector3,
  b: THREE.Vector3,
  padding: number,
  budget: ICollisionWitnessBudget,
): IEdgeQueryResult {
  const ray: THREE.Ray = new THREE.Ray(a, new THREE.Vector3().subVectors(b, a));
  const length: number = ray.direction.length();
  if (length <= 0) return null;
  const { triangles, values } = surface;
  const triangleCount: number = triangles.length / 3;
  // Keep the crossing reservation independent of the boxes screened out.
  if (!spendTriangles(budget, triangleCount)) return "budget";
  ray.direction.divideScalar(length);
  const crossings: number[] = [0, 1];
  const hit: THREE.Vector3 = new THREE.Vector3();
  for (const { ordinal } of readCrossingCollisionTriangles(
    surface,
    a,
    b,
    padding,
  )) {
    const i: number = ordinal * 3;
    if (
      ray.intersectTriangle(
        values[triangles[i]!]!,
        values[triangles[i + 1]!]!,
        values[triangles[i + 2]!]!,
        false,
        hit,
      ) !== null
    ) {
      const t: number = hit.distanceTo(a) / length;
      if (t > 0 && t < 1) crossings.push(t);
    }
  }
  // One winding pass per proposed span bounds the work even when coincident
  // crossings leave some spans empty.
  if (!spendTriangles(budget, triangleCount * (crossings.length - 1)))
    return "budget";
  crossings.sort((x: number, y: number): number => x - y);
  let best: IDeepestPoint | null = null;
  for (let i: number = 0; i + 1 < crossings.length; ++i) {
    if (crossings[i + 1]! - crossings[i]! <= 0) continue;
    const point: THREE.Vector3 = new THREE.Vector3().lerpVectors(
      a,
      b,
      (crossings[i]! + crossings[i + 1]!) / 2,
    );
    const depth: ICollisionDepth = closedDistance(surface, point);
    if (best === null || depth.separation < best.separation)
      best = { ...depth, point };
  }
  return best;
}

/**
 * Signed distance to a closed drawn surface. An exact directed cycle can
 * substitute its integer ray degree for the generalized winding sum. The
 * original nearest projection, triangle order and joint attribution apply to
 * both classifications.
 */
function closedDistance(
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

type ITriangleAngle = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
) => number;

function prepareTriangleAngle(point: THREE.Vector3): ITriangleAngle {
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const cross: THREE.Vector3 = new THREE.Vector3();
  return (pa, pb, pc): number => {
    a.subVectors(pa, point);
    b.subVectors(pb, point);
    c.subVectors(pc, point);
    const la: number = a.length();
    const lb: number = b.length();
    const lc: number = c.length();
    const numerator: number = a.dot(cross.crossVectors(b, c));
    const denominator: number =
      la * lb * lc + a.dot(b) * lc + a.dot(c) * lb + b.dot(c) * la;
    return 2 * Math.atan2(numerator, denominator);
  };
}

/**
 * How near the deepest point of a segment inside a convex solid is located,
 * metres along the segment: a tenth of a millimetre, below any depth a camera
 * reads, where 48 thirds had located it to nanometres.
 */
const DEEPEST: number = 1e-4;
