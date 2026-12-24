import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { IPosedSurface } from "./IPosedSurface";
import type { ITriangleHierarchy } from "./ITriangleHierarchy";
import { POSED_TRIANGLES } from "./POSED_TRIANGLES";
import { POSED_WINDING } from "./POSED_WINDING";
import { areSurfacesSeparated } from "./areSurfacesSeparated";
import { buildTriangleHierarchy } from "./buildTriangleHierarchy";
import { closedDeepest } from "./closedDeepest";
import { closedDistance } from "./closedDistance";
import { convexDeepest } from "./convexDeepest";
import { tolerance } from "./tolerance";

/**
 * Prepare the solid a collision part tests points against, or the reason it has
 * none.
 */
export function prepareCollisionSolid(
  part: IAutoMovieSceneCollision.IPart | undefined,
  surface: AutoMovieRenderInspectionGeometry.IPartSurface | undefined,
): CollisionSolidResult {
  const geometry: IAutoMovieSceneCollision.IPart["geometry"] | undefined = part?.geometry;
  if (geometry?.kind === "shape" && geometry.basis === "displayed") {
    const distance: (a: IAutoMovieVector3, b: IAutoMovieVector3) => number =
      AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(geometry.collider.shape)(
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
          convexDeepest(distance, a, b, limit, tolerance(0, a, b)),
      },
    };
  }
  if (surface === undefined || surface.owns !== undefined)
    return { success: false, type: "incomplete" };
  const posed: CollisionSurfaceRead = surface.read();
  if (!posed.success) return posed;
  if (!posed.surface.closed) return { success: false, type: "incomplete" };
  const native: IPosedSurface = posed.surface;
  return {
    success: true,
    solid: {
      bounds: native.bounds,
      error: native.error,
      cost: native.triangles.length / 3,
      hasLabels: native.label !== undefined,
      separateFrom: (other: IPosedSurface, margin: number): boolean => {
        const nativeTree: ITriangleHierarchy =
          native[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(native);
        if (native[POSED_WINDING]?.() === undefined) return false;
        return areSurfacesSeparated(
          other,
          other[POSED_TRIANGLES]?.() ?? buildTriangleHierarchy(other),
          native,
          nativeTree,
          margin,
        );
      },
      distance: (
        point: THREE.Vector3,
        outsideCutoff?: boolean,
      ): ICollisionDepth => closedDistance(native, point, outsideCutoff),
      deepest: (
        a: THREE.Vector3,
        b: THREE.Vector3,
        limit: number,
        budget: ICollisionWitnessBudget,
        outsideHint?: boolean,
      ): IEdgeQueryResult =>
        closedDeepest(native, a, b, Math.abs(limit), budget, outsideHint),
    },
  };
}
