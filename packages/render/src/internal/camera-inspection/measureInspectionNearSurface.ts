import { AutoMovieEngineText } from "@automovie/engine";
import type { IAutoMovieMeshRayHit, IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";
import { frameInspectionRay } from "../diagnostic-overlays/frameInspectionRay";
import type { IInspectionFrameRay } from "../diagnostic-overlays/IInspectionFrameRay";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import type { InspectionSurfacesResult } from "../collision-inspection/InspectionSurfacesResult";
import { isInspectionTriangleDrawn } from "../collision-inspection/isInspectionTriangleDrawn";
import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";

/**
 * Measure how much of a delivered frame is covered by surfaces nearer than a
 * distance that belong to no subject, such as a wall the camera faces at
 * close range.
 *
 * A fixed grid of 24 x 24 rays passes through the centres of equal cells of
 * the frame, each standing for 1/576 of its pixels. A ray is near when its
 * first opaque drawn surface beyond the near plane, a face its material culls
 * from the camera passed, lies at a depth along the view axis below
 * `distance` and under no subject root; a subject in front of a wall takes
 * its rays from the wall. The surfaces are the posed surfaces the frame
 * draws, read as `AutoMovieRenderInspection.pick` reads them, from meshes
 * whose world box reaches inside the distance. Instanced and batched meshes
 * and GPU-displaced materials among those are listed in `skipped` rather than
 * silently left out.
 *
 * @param props The frame, its subjects, the distance and the budget.
 * @returns The near fraction and each near node, or the budget it exceeded.
 */
export function measureInspectionNearSurface(
  props: AutoMovieRenderInspectionCamera.INearSurfaceProps,
): AutoMovieRenderInspectionCamera.INearSurfaceResult {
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
      triangleBudget,
    });
  if (!snapshot.success) return { success: false, reason: snapshot.reason };

  // Which snapshotted surfaces a subject root holds.
  const held: Set<THREE.Object3D> = new Set<THREE.Object3D>();
  for (const root of subjects)
    root.traverse((object: THREE.Object3D): void => {
      held.add(object);
    });

  const nodes: Map<string, INearSurfaceTally> = new Map<
    string,
    INearSurfaceTally
  >();
  const at: THREE.Vector3 = new THREE.Vector3();
  let near: number = 0;
  let rays: number = 0;
  for (let row: number = 0; row < NEAR_SURFACE_GRID; ++row)
    for (let column: number = 0; column < NEAR_SURFACE_GRID; ++column) {
      ++rays;
      const ray: IInspectionFrameRay | null = frameInspectionRay(
        camera,
        ((column + 0.5) / NEAR_SURFACE_GRID) * 2 - 1,
        1 - ((row + 0.5) / NEAR_SURFACE_GRID) * 2,
      );
      if (ray === null || ray.along <= 0) continue;
      // Travel at which the ray reaches the distance, clipped to the far plane.
      const reach: number = Math.min(
        ray.travel,
        (distance - ray.originDepth) / ray.along,
      );
      if (reach < 0) continue;
      let first: IAutoMovieMeshRayHit | null = null;
      let owner: IInspectionSurface | null = null;
      for (const surface of snapshot.value.surfaces) {
        const hit: IAutoMovieMeshRayHit | null = drawnHit(
          surface,
          ray,
          first === null ? reach : first.distance,
        );
        if (hit !== null && (first === null || hit.distance < first.distance)) {
          first = hit;
          owner = surface;
        }
      }
      if (first === null || owner === null || held.has(owner.object)) continue;
      at.set(...ray.origin).addScaledVector(
        new THREE.Vector3(...ray.direction),
        first.distance,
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
            AutoMovieEngineText.compareCodeUnits(a.path, b.path),
        ),
    },
  };
}

/*
 * Rays along each side of the frame: 24, so the 576 rays resolve a near share
 * to 1/576 of the frame while the whole grid costs less than the triangle
 * reads it follows.
 */
const NEAR_SURFACE_GRID: number = 24;

/*
 * The nearest triangle of a surface the frame draws along a ray within
 * `maximum` metres of travel, passing triangles their material culls from the
 * ray's side, such as a one-sided wall seen from behind.
 */
function drawnHit(
  surface: IInspectionSurface,
  ray: IInspectionFrameRay,
  maximum: number,
): IAutoMovieMeshRayHit | null {
  let excluded: Set<number> | null = null;
  for (;;) {
    const hit: IAutoMovieMeshRayHit | null = surface.caster.nearestHit(
      ray.origin,
      ray.direction,
      maximum,
      0,
      excluded === null ? undefined : { excludedTriangles: excluded },
    );
    if (
      hit === null ||
      isInspectionTriangleDrawn(surface, hit.triangle, ray.direction)
    )
      return hit;
    (excluded ??= new Set<number>()).add(hit.triangle);
  }
}

/*
 * The rays one near node took so far, with its nearest point.
 */
interface INearSurfaceTally {
  rays: number;
  depth: number;
  point: IAutoMovieVector3;
}
