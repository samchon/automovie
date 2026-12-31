import type {
  IAutoMovieFrameEdgeError,
  IAutoMovieResult,
} from "@automovie/interface";
import { Vector3, type Box3 } from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { supportsStockDisplayedSurface } from "../displayed-geometry/supportsStockDisplayedSurface";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { IMeasureCameraFrameEdgeSurfaceCut } from "./IMeasureCameraFrameEdgeSurfaceCut";
import type { IMeasureCameraFrameEdgeSurfaceProps } from "./IMeasureCameraFrameEdgeSurfaceProps";
import type { ISelectedCameraMeshes } from "./ISelectedCameraMeshes";
import { clipInspectionPolygon } from "./clipInspectionPolygon";
import { innermost } from "./innermost";
import { leaves } from "./leaves";
import { prepareCameraTriangles } from "./prepareCameraTriangles";
import type { prepareCameraWorldVertices } from "./prepareCameraWorldVertices";
import { projectedArea } from "./projectedArea";
import { refuseCameraMeasurement } from "./refuseCameraMeasurement";
import { selectCameraMeshes } from "./selectCameraMeshes";

/**
 * Check a required subject's drawn surface against the sides of the delivered
 * frame.
 *
 * Each drawn triangle of a mesh reaching beyond the near plane is clipped to
 * that plane, because the GPU draws nothing on the camera side of it. A
 * remaining vertex outside a side plane, beyond 32 ulps of the plane arithmetic
 * plus an owned skin's stated float32 tolerance, confirms the cut. The visible
 * fraction is the projected area, in normalized device units, of those clipped
 * triangles further clipped to the four side planes (Sutherland-Hodgman), over
 * their whole projected area. Front and back faces both count, so a closed
 * surface weighs its silhouette twice in both sums. The far plane is not
 * applied.
 *
 * @param props Subject meshes, frustum planes, projection and the triangle
 *   budget.
 * @returns `cut` with the triangles examined, the opacity of the cut surface
 *   and the visible fraction; `clear`; `over-budget` when the triangles to
 *   examine exceed the budget; or `unmeasured` with the reason.
 */
export function measureCameraFrameEdgeSurface(
  props: IMeasureCameraFrameEdgeSurfaceProps,
  shareVertices?: Parameters<typeof prepareCameraWorldVertices>[2],
): IAutoMovieResult<AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceClear | AutoMovieRenderInspectionCamera.IFrameEdgeSurfaceCut, IAutoMovieFrameEdgeError, null> {
  const { meshes, sides, near, projection, triangleBudget }: IMeasureCameraFrameEdgeSurfaceProps = props;
  if (triangleBudget < 0)
    return refuseCameraMeasurement(
      "frame-edge", "unmeasured", "$input.triangleBudget", triangleBudget,
      "Invalid frame-edge triangle budget.", "Give a nonnegative triangle budget.",
    );

  // 1. Keep meshes that reach beyond the near plane and count their triangles.
  const chosen: ISelectedCameraMeshes | "undecided" | undefined = selectCameraMeshes(
    meshes,
    triangleBudget,
    (world: Box3): boolean => innermost(world, near) > 0,
  );
  if (chosen === undefined)
    return refuseCameraMeasurement(
      "frame-edge", "over-budget", "$input.triangleBudget", triangleBudget,
      `Frame-edge check needs more than ${triangleBudget} triangles.`,
      "Increase the triangle budget for the frame-edge surface measurement.",
    );
  if (chosen === "undecided")
    return refuseCameraMeasurement(
      "frame-edge", "unmeasured", "$input.meshes", null,
      "The rounding of the shader leaves the drawn place of a skin undecided, because joints nearly cancel at a vertex, the skin is far from the origin of the world, or its material draws below highp.",
      "Turn joints that share a vertex less than a whole turn apart, place the scene nearer to the origin, and leave the precision of the material at highp.",
    );
  const { selected, triangles }: ISelectedCameraMeshes = chosen;

  // 2. Clip each triangle to the near half-space, then to the frame.
  const corners: [Vector3, Vector3, Vector3] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ];
  const [c0, c1, c2]: typeof corners = corners;
  const polygon: Vector3[] = Array.from({ length: 10 }, () => new Vector3());
  const inner: Vector3[] = Array.from({ length: 10 }, () => new Vector3());
  const scratch: Vector3[] = Array.from({ length: 10 }, () => new Vector3());
  let total: number = 0;
  let inside: number = 0;
  let cut: IMeasureCameraFrameEdgeSurfaceCut | undefined;
  for (const { mesh, ranges, slack } of selected) {
    const readTriangle: ReturnType<typeof prepareCameraTriangles> =
      prepareCameraTriangles(mesh, shareVertices);
    for (const range of ranges) {
      const opaque: boolean =
        isAutoMovieSkinnedMesh(mesh) ||
        supportsStockDisplayedSurface(range.material);
      for (let i: number = range.start; i + 2 < range.end; i += 3) {
        readTriangle(i, corners);
        let poly: readonly Vector3[];
        let count: number;
        if (
          near.distanceToPoint(c0) >= 0 &&
          near.distanceToPoint(c1) >= 0 &&
          near.distanceToPoint(c2) >= 0
        ) {
          poly = corners;
          count = 3;
        } else {
          count = clipInspectionPolygon(corners, 3, near, polygon);
          if (count < 3) continue;
          poly = polygon;
        }
        let allInsideSides: boolean = true;
        for (let s: number = 0; s < sides.length && allInsideSides; ++s) {
          const plane = sides[s]!;
          for (let k: number = 0; k < count; ++k) {
            if (plane.distanceToPoint(poly[k]!) < 0) {
              allInsideSides = false;
              break;
            }
          }
        }
        const area: number = projectedArea(poly, count, projection, scratch);
        total += area;
        if (allInsideSides) {
          inside += area;
          continue;
        }
        if (
          (cut === undefined || (opaque && !cut.opaque)) &&
          leaves(poly, count, sides, slack)
        )
          cut = { opaque };

        let kept: number = count;
        let src: Vector3[] = inner;
        let dst: Vector3[] = scratch;
        for (let k: number = 0; k < count; ++k) src[k]!.copy(poly[k]!);
        for (let s: number = 0; s < sides.length; ++s) {
          kept = clipInspectionPolygon(src, kept, sides[s]!, dst);
          if (kept === 0) break;
          const next: Vector3[] = src;
          src = dst;
          dst = next;
        }
        if (kept >= 3) inside += projectedArea(src, kept, projection, dst);
      }
    }
  }
  if (cut === undefined)
    return { success: true, value: { type: "clear", triangles } };
  return {
    success: true,
    value: {
      type: "cut",
      triangles,
      opaque: cut.opaque,
      ...(total > 0 ? { fraction: Math.min(1, inside / total) } : {}),
    },
  };
}
