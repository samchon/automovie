import type { Keypoint } from "@tensorflow-models/pose-detection";

import type { IPhotoPose } from "../../../photo/runtime/structures/IPhotoPose";
import type { IPhotoPoseSite } from "../../../photo/runtime/structures/IPhotoPoseSite";
import type { PhotoPoseSiteName } from "../../../photo/runtime/structures/PhotoPoseSiteName";
import { PHOTO_POSE_SITES } from "./PHOTO_POSE_SITES";

/**
 * Carry BlazePose's sites from the working image onto the photo.
 *
 * BlazePose scales its normalized landmarks by the working image's size, so
 * its coordinates are image edges: x = 0 is the left side of the first
 * column. Multiplying by original pixels per working pixel gives the photo's
 * edge coordinate, and subtracting one half gives its pixel centre.
 *
 * @param score The pose presence score.
 * @param keypoints BlazePose's sites on the working image.
 * @param scaleX Photo columns per working column.
 * @param scaleY Photo rows per working row.
 * @returns The pose at the photo's pixel centres.
 * @throws {Error} When the sites differ from BlazePose's 33 in order, or lack a score.
 */
export function readPhotoPose(
  score: number,
  keypoints: Keypoint[],
  scaleX: number,
  scaleY: number,
): IPhotoPose {
  if (keypoints.length !== PHOTO_POSE_SITES.length)
    throw new Error(`BlazePose returned ${keypoints.length} sites instead of 33`);
  const sites: IPhotoPoseSite[] = keypoints.map(
    (keypoint: Keypoint, i: number): IPhotoPoseSite => {
      const name: PhotoPoseSiteName = PHOTO_POSE_SITES[i]!;
      if (keypoint.name !== name || keypoint.score === undefined)
        throw new Error(`BlazePose site ${i} is not a scored ${name}`);
      return {
        name,
        x: keypoint.x * scaleX - 0.5,
        y: keypoint.y * scaleY - 0.5,
        visibility: keypoint.score,
      };
    },
  );
  return { score, sites };
}
