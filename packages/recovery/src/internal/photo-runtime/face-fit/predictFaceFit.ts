import type { IPhotoFace } from "../../../photo/runtime/structures/IPhotoFace";
import { correctFaceSpans, type IFaceModel } from "./faceModel";
import { faceProjection, type IPoint } from "./faceProjection";

/**
 * MediaPipe proxies for the HM08 measurement sites on a neutral front view.
 * Nasion (8) and subnasale (2) follow the landmark list in
 * [3D Facial Normotypes](https://pmc.ncbi.nlm.nih.gov/articles/PMC13666107/).
 * Eye corners and
 * vermilion follow the same contour endpoints as fitPhotoFace. Match the
 * closed-mouth HM08 midpoint by averaging both inner margins. These are
 * detector proxies, with no observed depth or per-vertex confidence.
 */
export function predictFaceFit(
  model: IFaceModel,
  face: IPhotoFace,
): (number | null)[] | null {
  function point(i: number): IPoint {
    const p = face.points[i];
    return { x: p?.x ?? NaN, y: p?.y ?? NaN, depth: 0 };
  }
  const upper = point(13);
  const lower = point(14);
  const projection = faceProjection({
    outerLeft: point(263),
    outerRight: point(33),
    innerLeft: point(362),
    innerRight: point(133),
    mouthLeft: point(291),
    mouthRight: point(61),
    root: point(8),
    base: point(2),
    lip: point(17),
    contact: {
      x: (upper.x + lower.x) / 2,
      y: (upper.y + lower.y) / 2,
      depth: 0,
    },
  });
  return projection ? correctFaceSpans(model, projection) : null;
}
