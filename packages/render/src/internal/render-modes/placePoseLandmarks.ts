import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IPoseFigure } from "./IPoseFigure";
import type { IPoseLandmarks } from "./IPoseLandmarks";
import { POSE_WHOLEBODY_TOES } from "./POSE_WHOLEBODY_TOES";

/**
 * Gather the placed whole-body keypoints bound to one figure's skins.
 *
 * A toe keypoint is the mean of its big-toe and small-toe pixels, as
 * Wan2.2-Animate's `split_pose2d_kps_to_aa` averages them, and needs both in
 * front of the camera; like a BODY_18 joint it ignores occlusion. A face point
 * is kept only while the camera sees it: `visible` means its surface faces the
 * camera and nothing drawn lies in front of it. Heels are never drawn.
 *
 * @returns The figure's keypoints, or null when none is bound to its skins.
 */
export function placePoseLandmarks(
  figure: IPoseFigure,
  landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[],
): IPoseLandmarks | null {
  const skins: ReadonlySet<string> | undefined = figure.skins;
  if (skins === undefined) return null;
  const owned: AutoMovieRenderInspection.IPlacedLandmark[] = landmarks.filter(
    ({ path }: AutoMovieRenderInspection.IPlacedLandmark): boolean =>
      skins.has(path),
  );
  if (owned.length === 0) return null;
  const pixels: Map<number, IPoseLandmarks.IPixel> = new Map();
  const face: IPoseLandmarks.IFacePoint[] = [];
  for (const { index, point } of owned) {
    if (point.state === "ended" || point.pixel === null) continue;
    if (index <= 22) pixels.set(index, point.pixel);
    else if (point.state === "visible")
      face.push({ index, pixel: point.pixel });
  }
  return {
    toes: POSE_WHOLEBODY_TOES.map(
      ({ toes: [big, small] }): IPoseLandmarks.IPixel | null => {
        const a: IPoseLandmarks.IPixel | undefined = pixels.get(big);
        const b: IPoseLandmarks.IPixel | undefined = pixels.get(small);
        return a === undefined || b === undefined
          ? null
          : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      },
    ),
    face,
  };
}
