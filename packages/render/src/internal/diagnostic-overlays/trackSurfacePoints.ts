import type {
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieTrackedPoint,
} from "@automovie/interface";
import * as THREE from "three";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import type { IPreparedFrameInspectionRay } from "./IPreparedFrameInspectionRay";
import type { ISurfaceOwner } from "./ISurfaceOwner";
import type { ITrackRay } from "./ITrackRay";
import { aimTrackRay } from "./aimTrackRay";
import { findSurfaceOwners } from "./findSurfaceOwners";
import { hideTrackRays } from "./hideTrackRays";
import { meanTrianglePoint } from "./meanTrianglePoint";
import { prepareFrameInspectionRay } from "./prepareFrameInspectionRay";
import { readPointTriangle } from "./readPointTriangle";

/**
 * Place surface points in one settled frame, in their order.
 *
 * Each point is the barycentric mean of its triangle's posed world corners,
 * projected by the camera. Kubric places its annotated points the same way, from
 * an object's own coordinates through its pose and the camera (`reproject` and
 * `project_point` in `challenges/point_tracking/dataset.py`, Apache-2.0, commit
 * 63243f347584f034020a022cbb6258b201940ed4). Its
 * `estimate_occlusion_by_depth_and_segment` reads occlusion from a rendered
 * depth map; here a ray to the point asks the drawn triangles, so the answer
 * does not depend on the raster. It reads only this frame, which makes a direct
 * seek equal sequential playback.
 *
 * @reference [Kubric](https://github.com/google-research/kubric): how annotated points
 * are placed
 */
export function trackSurfacePoints(
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  points: readonly IAutoMovieDrawnSurfacePoint[],
): IAutoMovieTrackedPoint[] {
  if (points.length === 0) return [];
  scene.updateMatrixWorld();
  updateWorldPlacement(camera);
  const owners: ReadonlyMap<string, ISurfaceOwner | null> = findSurfaceOwners(
    scene,
    camera,
    new Set(points.map(({ path }: IAutoMovieDrawnSurfacePoint): string => path)),
  );
  const frameRay: IPreparedFrameInspectionRay = prepareFrameInspectionRay(
    camera,
  );
  const rays: ITrackRay[] = [];
  const tracked: IAutoMovieTrackedPoint[] = points.map(
    (
      point: IAutoMovieDrawnSurfacePoint,
      index: number,
    ): IAutoMovieTrackedPoint => {
      const triangle: IInspectionSurface | null = readPointTriangle(
        scene,
        owners.get(point.path),
        point,
      );
      if (triangle === null) return { state: "ended" };
      const at: THREE.Vector3 = meanTrianglePoint(
        triangle.positions,
        point.barycentric,
      );
      const clip: THREE.Vector4 = new THREE.Vector4(at.x, at.y, at.z, 1)
        .applyMatrix4(camera.matrixWorldInverse)
        .applyMatrix4(camera.projectionMatrix);
      const placed: IAutoMovieTrackedPoint.IPlaced = {
        state: "offscreen",
        pixel:
          clip.w > 0
            ? {
                x: ((clip.x / clip.w + 1) / 2) * width,
                y: ((1 - clip.y / clip.w) / 2) * height,
              }
            : null,
        depth: frameRay.depth(at),
        point: { x: at.x, y: at.y, z: at.z },
      };
      // The clip volume of the camera's own depth convention.
      const floor: number =
        camera.coordinateSystem === THREE.WebGLCoordinateSystem &&
        !camera.reversedDepth
          ? -clip.w
          : 0;
      if (
        clip.w <= 0 ||
        Math.abs(clip.x) > clip.w ||
        Math.abs(clip.y) > clip.w ||
        clip.z < floor ||
        clip.z > clip.w
      )
        return placed;
      const ray: IInspectionFrameRay | null = frameRay.ray(
        clip.x / clip.w,
        clip.y / clip.w,
      );
      if (ray === null) return placed;
      if (!showsTriangle(triangle, ray.direction))
        return { ...placed, state: "occluded" };
      const aim: ITrackRay | null = aimTrackRay(index, ray, at);
      if (aim !== null) rays.push(aim);
      return { ...placed, state: "visible" };
    },
  );
  const { hidden, doubtful }: ReturnType<typeof hideTrackRays> = hideTrackRays(
    scene,
    camera,
    rays,
  );
  for (const { index } of rays) {
    const placed: IAutoMovieTrackedPoint = tracked[index]!;
    if (placed.state === "ended") continue;
    if (hidden.has(index)) placed.state = "occluded";
    else if (doubtful.has(index)) placed.state = "unresolved";
  }
  return tracked;
}

/**
 * Whether three draws the side of a lone triangle that faces against a ray. The
 * wound normal decides, so a point on the triangle's very edge is answered too.
 */
function showsTriangle(
  { positions: p, materials, mirrored }: IInspectionSurface,
  direction: readonly number[],
): boolean {
  const normal: THREE.Vector3 = new THREE.Vector3(
    p[3]! - p[0]!,
    p[4]! - p[1]!,
    p[5]! - p[2]!,
  ).cross(
    new THREE.Vector3(p[6]! - p[0]!, p[7]! - p[1]!, p[8]! - p[2]!),
  );
  const facing: number =
    normal.x * direction[0]! +
    normal.y * direction[1]! +
    normal.z * direction[2]!;
  const side: THREE.Side = materials[0]!.side;
  return (
    facing !== 0 &&
    (side === THREE.DoubleSide ||
      (side === THREE.FrontSide) === (facing < 0 !== mirrored))
  );
}
