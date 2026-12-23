import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { fitPhotoPortrait } from "../../internal/photo-face/fitPhotoPortrait";
import type { IPhotoFace } from "../runtime/structures/IPhotoFace";
import type { IPhotoFaceFit } from "./IPhotoFaceFit";

/**
 * Estimate head fields from Face Mesh landmarks on a neutral, unmirrored front
 * view with open eyes and closed lips. All points use original photo pixels.
 *
 * Without `mmPerPixel`, the baseline `faceWidth` stands in for the frontal
 * cheek chord, `scale.type` is `"assumed"`, and the photo sets proportions
 * only.
 *
 * A field keeps its baseline value, and `omissions` names its first failed
 * check, in this order:
 *
 * - `depth`: a frontal chord cannot measure the upper vermilion.
 * - `view`: the pose is unavailable, or yaw or pitch exceeds 5 degrees, the
 *   ISO/IEC 39794-5 frontal tolerance.
 * - `lips`: the lips are parted or unmeasured. This leaves the mouth, nose
 *   width and eye openings at the baseline, since
 *   an expression that parts the lips also moves the alae and lids.
 * - `scale`: no usable scale exists.
 * - `landmarks`: a site is missing or not finite.
 * - `domain`: the value lies outside the Human field's range. Values are never
 *   clipped.
 *
 * The fit cannot detect a closed-lip smile or a mirrored photo. It reads the
 * photo as an orthographic projection, so a near camera widens features in
 * front of the cheeks, such as the mouth and the nose.
 */
export function fitPhotoFace(
  head: IAutoMovieHumanHeadIdentity, face: IPhotoFace, mmPerPixel?: number,
): IPhotoFaceFit {
  return fitPhotoPortrait(head, face, mmPerPixel);
}
