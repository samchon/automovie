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
  camera.updateMatrixWorld();
  const snapshot: InspectionSurfacesResult =
    snapshotInspectionSurfaces({
      scene,
      camera,
      // The camera looks down its local -z, so depth is the negated view z. A
      // box wholly behind the eye shows nothing, however near.
      admit: (box: THREE.Box3): boolean => {
        let nearest: number = Infinity;
        let farthest: number = -Infinity;
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
              const depth: number = -corner.set(x, y, z).applyMatrix4(view).z;
              nearest = Math.min(nearest, depth);
              farthest = Math.max(farthest, depth);
            }
        return nearest < distance && farthest > 0;
      },
      opaqueOnly: true,
      query: { type: "budget", triangleBudget },
    });
  if (!snapshot.success)
    return refuseCameraMeasurement(
      "near-surface", "over-budget", "$input.triangleBudget", triangleBudget,
      snapshot.reason, "Increase the triangle budget for the near-surface measurement.",
    );

  // Which snapshotted surfaces a subject root holds.
  const held: Set<THREE.Object3D> = new Set<THREE.Object3D>();
  for (const root of subjects)
    root.traverse((object: THREE.Object3D): void => {
      held.add(object);
    });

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
  const nearDepth: number = camera.reversedDepth
    ? 1
    : camera.coordinateSystem === THREE.WebGLCoordinateSystem
      ? -1
      : 0;
  const farDepth: number = nearDepth === 1 ? 0 : 1;
  const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
    camera.matrixWorld,
  );
  const forward: THREE.Vector3 = camera.getWorldDirection(new THREE.Vector3());
  const originVec: THREE.Vector3 = new THREE.Vector3();
  const endVec: THREE.Vector3 = new THREE.Vector3();
  const dirVec: THREE.Vector3 = new THREE.Vector3();
  const diffVec: THREE.Vector3 = new THREE.Vector3();
  const rayOrigin: [number, number, number] = [0, 0, 0];
  const rayDirection: [number, number, number] = [0, 0, 0];
  const ray: IInspectionFrameRay = {
    origin: rayOrigin,
    direction: rayDirection,
    travel: 0,
    depth: (point: THREE.Vector3): number =>
      forward.dot(diffVec.subVectors(point, eye)),
    along: 0,
    originDepth: 0,
  };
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
      const ndcX: number = ((column + 0.5) / NEAR_SURFACE_GRID) * 2 - 1;
      originVec.set(ndcX, ndcY, nearDepth).unproject(camera);
      endVec.set(ndcX, ndcY, farDepth).unproject(camera);
      dirVec.subVectors(endVec, originVec);
      const travel: number = dirVec.length();
      if (travel === 0) continue;
      dirVec.divideScalar(travel);
      const along: number = forward.dot(dirVec);
      if (along <= 0) continue;
      const originDepth: number = forward.dot(diffVec.subVectors(originVec, eye));
      // Travel at which the ray reaches the distance, clipped to the far plane.
      const reach: number = Math.min(
        travel,
        (distance - originDepth) / along,
      );
      if (reach < 0) continue;
      rayOrigin[0] = originVec.x;
      rayOrigin[1] = originVec.y;
      rayOrigin[2] = originVec.z;
      rayDirection[0] = dirVec.x;
      rayDirection[1] = dirVec.y;
      rayDirection[2] = dirVec.z;
      let winning: number = -1;
      let nearest: number = reach;
      traverse(rayOrigin, rayDirection, reach, 0, (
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
      at.copy(originVec).addScaledVector(
        step.copy(dirVec),
        nearest,
      );
      const depth: number = forward.dot(diffVec.subVectors(at, eye));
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
