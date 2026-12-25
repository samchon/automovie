import type { IPhotoFace } from "../../../photo/runtime/structures/IPhotoFace";
import type { IPhotoFacePoint } from "../../../photo/runtime/structures/IPhotoFacePoint";
import { FACE_SPANS } from "./FACE_SPANS";
import type { IFaceModel } from "./IFaceModel";
import type { IFaceSiteTable } from "./IFaceSiteTable";
import type { IPoint } from "./IPoint";
import type { IProjection } from "./IProjection";
import { MEDIAPIPE_FACE_SITES } from "./MEDIAPIPE_FACE_SITES";
import { correctFaceSpans } from "./correctFaceSpans";
import { faceProjection } from "./faceProjection";
import { readFaceSites } from "./readFaceSites";

/** Correct the chords of a neutral front view, by head field and in photo pixels. */
export function predictFaceFit(
  model: IFaceModel,
  face: IPhotoFace,
  sites: IFaceSiteTable = MEDIAPIPE_FACE_SITES,
): Record<string, number | null> | null {
  const projection: IProjection | null = faceProjection(
    FACE_SPANS,
    readFaceSites(sites, (index: number): IPoint => {
      const p: IPhotoFacePoint | null | undefined = face.points[index];
      return { x: p?.x ?? NaN, y: p?.y ?? NaN, depth: 0 };
    }),
  );
  return projection ? correctFaceSpans(model, projection) : null;
}
