import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieMeshRayHit,
  IAutoMovieNearSurfaceError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IInspectionRayTraversal } from "../collision-inspection/IInspectionRayTraversal";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { InspectionSurfacesResult } from "../collision-inspection/InspectionSurfacesResult";
import { inspectionRayOptions } from "../collision-inspection/inspectionRayOptions";
import { prepareInspectionRayTraversal } from "../collision-inspection/prepareInspectionRayTraversal";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import type { IInspectionFrameRay } from "../diagnostic-overlays/IInspectionFrameRay";
import type { IPreparedFrameInspectionRay } from "../diagnostic-overlays/IPreparedFrameInspectionRay";
import { prepareFrameInspectionRay } from "../diagnostic-overlays/prepareFrameInspectionRay";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { ICameraRaySurface } from "./ICameraRaySurface";
import type { INearSurfaceTally } from "./INearSurfaceTally";
import { NEAR_SURFACE_GRID } from "./NEAR_SURFACE_GRID";
import { drawnHit } from "./drawnHit";
import { refuseCameraMeasurement } from "./refuseCameraMeasurement";

/**
 * Estimate near non-subject coverage from a 24 by 24 ray grid.
 *
 * Use the first opaque surface in view-axis depth. Report unreadable meshes
 * within the requested distance.
 */
export function measureInspectionNearSurface(
  props: AutoMovieRenderInspectionCamera.INearSurfaceProps,
): IAutoMovieResult<AutoMovieRenderInspectionCamera.INearSurface, IAutoMovieNearSurfaceError, null> {
  const {
    scene,
    camera,
    subjects,
    distance,
    triangleBudget,
  }: AutoMovieRenderInspectionCamera.INearSurfaceProps = props;
  const corner: THREE.Vector3 = new THREE.Vector3();
  const view: THREE.Matrix4 = camera.matrixWorldInverse;
  scene.updateMatrixWorld();
  updateWorldPlacement(camera);

  // Which snapshotted surfaces a subject root holds.
  const held: Set<THREE.Object3D> = new Set<THREE.Object3D>();
  for (const root of subjects)
    root.traverse((object: THREE.Object3D): void => {
      held.add(object);
    });

  const snapshot: InspectionSurfacesResult =
    snapshotInspectionSurfaces({
      scene,
      camera,
      // The camera looks down its local -z, so depth is the negated view z. A
      // box wholly behind the eye shows nothing, however near.
      admit: (box: THREE.Box3): boolean => {
        const minX: number = box.min.x;
        const maxX: number = box.max.x;
        const minY: number = box.min.y;
        const maxY: number = box.max.y;
        const minZ: number = box.min.z;
        const maxZ: number = box.max.z;
        let nearest: number = Infinity;
        let farthest: number = -Infinity;
        for (let mask: number = 0; mask < 8; ++mask) {
          const depth: number = -corner
            .set(
              (mask & 1) === 0 ? minX : maxX,
              (mask & 2) === 0 ? minY : maxY,
              (mask & 4) === 0 ? minZ : maxZ,
            )
            .applyMatrix4(view).z;
          if (depth < nearest) nearest = depth;
          if (depth > farthest) farthest = depth;
        }
        return nearest < distance && farthest > 0;
      },
      opaqueOnly: true,
      skipIfAll: held,
      query: { type: "budget", triangleBudget },
    });
  if (!snapshot.success)
    return refuseCameraMeasurement(
      "near-surface", "over-budget", "$input.triangleBudget", triangleBudget,
      snapshot.reason, "Increase the triangle budget for the near-surface measurement.",
    );

  const totalRays: number = NEAR_SURFACE_GRID * NEAR_SURFACE_GRID;
  if (
    snapshot.value.surfaces.length === 0 ||
    snapshot.value.surfaces.every((surface: IInspectionSurface): boolean =>
      held.has(surface.object),
    )
  )
    return {
      success: true,
      value: {
        rays: totalRays,
        fraction: 0,
        triangles: snapshot.value.triangles,
        skipped: snapshot.value.skipped,
        nodes: [],
      },
    };

  const surfaces: ICameraRaySurface[] = snapshot.value.surfaces.map(
    (surface: IInspectionSurface, ordinal: number): ICameraRaySurface => ({
      ...surface,
      ordinal,
      options: inspectionRayOptions(surface.materials, surface.mirrored),
    }),
  );
  const traverse: IInspectionRayTraversal<ICameraRaySurface> = prepareInspectionRayTraversal(
    surfaces,
  );
  const frameRay: IPreparedFrameInspectionRay = prepareFrameInspectionRay(
    camera,
  );
  const step: THREE.Vector3 = new THREE.Vector3();
  const nodes: Map<string, INearSurfaceTally> = new Map<
    string,
    INearSurfaceTally
  >();
  const at: THREE.Vector3 = new THREE.Vector3();
  let near: number = 0;
  let rays: number = 0;
  for (let row: number = 0; row < NEAR_SURFACE_GRID; ++row) {
    const ndcY: number = 1 - ((row + 0.5) / NEAR_SURFACE_GRID) * 2;
    for (let column: number = 0; column < NEAR_SURFACE_GRID; ++column) {
      ++rays;
      const ray: IInspectionFrameRay | null = frameRay.scratch(
        ((column + 0.5) / NEAR_SURFACE_GRID) * 2 - 1,
        ndcY,
      );
      if (ray === null || ray.along <= 0) continue;
      // Travel at which the ray reaches the distance, clipped to the far plane.
      const reach: number = Math.min(
        ray.travel,
        (distance - ray.originDepth) / ray.along,
      );
      if (reach < 0) continue;
      let winning: number = -1;
      let nearest: number = reach;
      traverse(ray.origin, ray.direction, reach, 0, (
        surface: ICameraRaySurface,
        far: number,
      ): number => {
        const hit: IAutoMovieMeshRayHit | null = drawnHit(surface, ray, far, surface.options);
        if (
          hit !== null && (winning < 0 || hit.distance < nearest || (hit.distance === nearest && surface.ordinal < winning))
        ) {
          winning = surface.ordinal;
          nearest = hit.distance;
        }
        return nearest;
      });
      if (winning < 0) continue;
      const owner: ICameraRaySurface = surfaces[winning]!;
      if (held.has(owner.object)) continue;
      at.set(ray.origin[0], ray.origin[1], ray.origin[2]).addScaledVector(
        step.set(ray.direction[0], ray.direction[1], ray.direction[2]),
        nearest,
      );
      const depth: number = ray.depth(at);
      // The reach rounds; the depth decides.
      if (depth >= distance) continue;
      ++near;
      const node: INearSurfaceTally | undefined = nodes.get(owner.path);
      if (node === undefined)
        nodes.set(owner.path, {
          rays: 1,
          depth,
          point: { x: at.x, y: at.y, z: at.z },
        });
      else {
        ++node.rays;
        if (depth < node.depth) {
          node.depth = depth;
          node.point = { x: at.x, y: at.y, z: at.z };
        }
      }
    }
  }
  return {
    success: true,
    value: {
      rays,
      fraction: near / rays,
      triangles: snapshot.value.triangles,
      skipped: snapshot.value.skipped,
      nodes: [...nodes.entries()]
        .map(
          ([path, node]: [
            string,
            INearSurfaceTally,
          ]): AutoMovieRenderInspectionCamera.INearSurfaceNode => ({
            path,
            fraction: node.rays / rays,
            depth: node.depth,
            point: node.point,
          }),
        )
        .sort(
          (
            a: AutoMovieRenderInspectionCamera.INearSurfaceNode,
            b: AutoMovieRenderInspectionCamera.INearSurfaceNode,
          ): number =>
            b.fraction - a.fraction ||
            AutoMovieGeometryText.compareCodeUnits(a.path, b.path),
        ),
    },
  };
}
