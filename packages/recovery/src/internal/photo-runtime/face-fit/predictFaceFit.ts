import type { IPhotoFace } from "../../../photo/runtime/structures/IPhotoFace";
import { readPhotoSites } from "../../photo-part/readPhotoSites";
import { FACE_SPANS } from "./FACE_SPANS";
import type { IFaceModel } from "./IFaceModel";
import type { IFaceSiteTable } from "./IFaceSiteTable";
import type { IProjection } from "./IProjection";
import { MEDIAPIPE_FACE_SITES } from "./MEDIAPIPE_FACE_SITES";
import { correctFaceSpans } from "./correctFaceSpans";
import { faceProjection } from "./faceProjection";

/** Correct the chords of a neutral front view, by head field and in photo pixels. */
export function predictFaceFit(
  model: IFaceModel,
  face: IPhotoFace,
  sites: IFaceSiteTable = MEDIAPIPE_FACE_SITES,
): Record<string, number | null> | null {
  const projection: IProjection | null = faceProjection(
    FACE_SPANS,
    Object.fromEntries(Array.from(readPhotoSites(sites, face.points), (
      [name, point],
    ) =>
      [name, { ...point, depth: 0 }] as const)),
  );
  return projection ? correctFaceSpans(model, projection) : null;
}
