import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import { closedDeepest } from "./closedDeepest";
import { closedDistance } from "./closedDistance";
import { convexDeepest } from "./convexDeepest";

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
