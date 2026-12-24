import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IPhotoSubjectModel } from "../../photo/IPhotoSubjectModel";
import type { IPhotoSubjectView } from "../../photo/IPhotoSubjectView";
import type { IPhotoMeshEdge } from "./IPhotoMeshEdge";
import { projectPhotoSubject } from "./projectPhotoSubject";

/**
 * Measure how far every point of a photo's outline lies outside the model's
 * outline, in pixels and negative inside.
 *
 * The model's outline runs along the edges whose triangles all lie on one side
 * of them in the picture. A point is measured across the nearest such edge, so
 * the distance has a slope where it is zero.
 *
 * @param edges The edges of the surface.
 * @returns Null when the model shows no outline or lies behind the camera.
 */
export function measurePhotoOutline(
  camera: IPhotoSubjectView.ICamera,
  surface: NonNullable<IPhotoSubjectModel.IShape["surface"]>,
  edges: readonly IPhotoMeshEdge[],
  points: readonly Readonly<AutoMovieVector2Tuple>[],
): number[] | null {
  const { positions, indices } = surface;
  const pixels: AutoMovieVector2Tuple[] = [];
  for (let i: number = 0; i + 2 < positions.length; i += 3) {
    const pixel: AutoMovieVector2Tuple | null = projectPhotoSubject(camera, [
      positions[i]!,
      positions[i + 1]!,
      positions[i + 2]!,
    ]);
    if (pixel === null) return null;
    pixels.push(pixel);
  }
  /** Start, unit direction, length and outward side of each outline edge. */
  const rims: number[][] = [];
  for (const { from, to, faces } of edges) {
    const [ax, ay]: AutoMovieVector2Tuple = pixels[from]!;
    const [bx, by]: AutoMovieVector2Tuple = pixels[to]!;
    const length: number = Math.hypot(bx - ax, by - ay);
    if (!(length > 0)) continue;
    const dx: number = (bx - ax) / length;
    const dy: number = (by - ay) / length;
    let left: boolean = false;
    let right: boolean = false;
    for (const face of faces)
      for (let k: number = 0; k < 3; k++) {
        const corner: number = indices[3 * face + k]!;
        if (corner === from || corner === to) continue;
        const [cx, cy]: AutoMovieVector2Tuple = pixels[corner]!;
        const across: number = (cx - ax) * dy - (cy - ay) * dx;
        left ||= across < 0;
        right ||= across > 0;
      }
    if (left === right) continue;
    const side: number = right ? -1 : 1;
    rims.push([ax, ay, dx, dy, length, side]);
  }
  if (rims.length === 0) return null;
  return points.map(([x, y]: Readonly<AutoMovieVector2Tuple>): number => {
    let nearest: number = Infinity;
    let signed: number = 0;
    for (const [ax, ay, dx, dy, length, side] of rims) {
      const u: number = x - ax!;
      const v: number = y - ay!;
      const along: number = u * dx! + v * dy!;
      const across: number = u * dy! - v * dx!;
      const beyond: number = along < 0
        ? along
        : along > length!
          ? along - length!
          : 0;
      const distance: number = across * across + beyond * beyond;
      if (distance < nearest) {
        nearest = distance;
        signed = side! * across;
      }
    }
    return signed;
  });
}
