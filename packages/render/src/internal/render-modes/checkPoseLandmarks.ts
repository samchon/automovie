import type { IAutoMovieWholeBodyLandmark } from "@automovie/interface";

/**
 * Refuse a whole-body landmark binding the pose pass cannot draw: an index
 * outside the feet (17 to 22) and the inner face (40 to 90), or one index
 * bound twice on the same drawn skin.
 *
 * The jaw contour, 23 to 39, follows the visible silhouette as the head turns
 * (Zhu et al., CVPR 2016, "landmark marching"), so a single surface point
 * would draw it in the wrong place once the head turns.
 *
 * @throws {Error} Naming the offending landmark.
 */
export function checkPoseLandmarks(
  landmarks: readonly IAutoMovieWholeBodyLandmark[],
): void {
  const seen: Set<string> = new Set<string>();
  for (const [order, { index, site }] of landmarks.entries()) {
    if (!Number.isInteger(index) || index < 17 || index > 90)
      throw new Error(
        `Whole-body landmark ${order} has index ${index}; bind 17 to 22 or 40 to 90.`,
      );
    if (index >= 23 && index <= 39)
      throw new Error(
        `Whole-body landmark ${order} binds jaw contour index ${index}, which moves along the silhouette and is not one surface point.`,
      );
    const key: string = `${index}\u0000${site.path}`;
    if (seen.has(key))
      throw new Error(
        `Whole-body landmark ${order} binds index ${index} on "${site.path}" a second time.`,
      );
    seen.add(key);
  }
}
