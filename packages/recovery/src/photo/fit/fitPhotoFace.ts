import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import { measurePhotoPart } from "../../internal/photo-part/measurePhotoPart";
import { readPhotoField } from "../../internal/photo-part/readPhotoField";
import { writePhotoField } from "../../internal/photo-part/writePhotoField";
import { MEDIAPIPE_FACE_SITES } from "../../internal/photo-runtime/face-fit/MEDIAPIPE_FACE_SITES";
import type { IFaceModel } from "../../internal/photo-runtime/face-fit/faceModel";
import { predictFaceFit } from "../../internal/photo-runtime/face-fit/predictFaceFit";
import { HUMAN_PHOTO_FACE } from "../HUMAN_PHOTO_FACE";
import type { IPhotoPartFit } from "../IPhotoPartFit";
import type { IPhotoFace } from "../runtime/structures/IPhotoFace";
import type { IPhotoFaceFit } from "./IPhotoFaceFit";
import type { IPhotoFaceOptions } from "./IPhotoFaceOptions";

/**
 * Estimate head fields from face landmarks on a neutral, unmirrored front view
 * with open eyes and closed lips. All points use original photo pixels.
 *
 * Without `mmPerPixel`, the baseline `faceWidth` stands in for the width of the
 * cheeks, `scale.type` is `"assumed"`, and the photo sets proportions only.
 * Pass null for an invalid reference to prevent that substitution.
 *
 * A field keeps its baseline value, and `omissions` names its first failed
 * check, in the order of `measurePart`. Parted or unmeasured lips count as
 * `lips` and leave the mouth, nose width, eye openings and every learned
 * correction at the baseline. Values are never clipped.
 *
 * The fit cannot detect a closed-lip smile or a mirrored photo.
 *
 * @param model Optional learned corrections from loadFaceFit. They replace a
 *   projected span only when every check passes and their value is in range.
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export function fitPhotoFace(
  head: IAutoMovieHumanHeadIdentity, face: IPhotoFace, mmPerPixel?: number | null, model?: IFaceModel,
  options: IPhotoFaceOptions = {},
): IPhotoFaceFit {
  const { part = HUMAN_PHOTO_FACE, sites = MEDIAPIPE_FACE_SITES, limits, tiltDegrees } = options;
  const known: unknown = readPhotoField(head, part.scale);
  const fit: IPhotoPartFit<"lips"> = measurePhotoPart(part, sites, face.points, {
    mmPerPixel, limits, tiltDegrees,
    known: typeof known === "number" ? { [part.scale]: known } : {},
    correction: model && {
      fields: model.axes.filter((_: string, i: number): boolean => model.enabled[i]!),
      read: (): Record<string, number | null> | null => predictFaceFit(model, face, sites),
    },
  });
  let result: IAutoMovieHumanHeadIdentity = head;
  for (const { field, value } of fit.estimates)
    result =
    writePhotoField(result, field, value);
  return { head: result, ...fit };
}
