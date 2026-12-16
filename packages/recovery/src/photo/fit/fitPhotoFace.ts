import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IPhotoFace } from "../runtime/structures/IPhotoFace";
import type { IPhotoFacePoint } from "../runtime/structures/IPhotoFacePoint";
import type { IFaceModel } from "../../internal/photo-runtime/face-fit/faceModel";
import { FACE_AXES } from "../../internal/photo-runtime/face-fit/faceProjection";
import { predictFaceFit } from "../../internal/photo-runtime/face-fit/predictFaceFit";

import type { IPhotoFaceEstimate } from "./IPhotoFaceEstimate";
import type { IPhotoFaceFit } from "./IPhotoFaceFit";

/**
 * Estimate projected spans on a neutral, unmirrored front view with open eyes
 * and closed lips. All points already use original photo pixels. Without a
 * scale at the face, preserve the baseline width and fit proportions to it.
 *
 * These image chords approximate paired landmarks at similar depths. They
 * cannot establish depth or confirm the underlying anatomical landmarks.
 * Vertex references follow MediaPipe's eye, lip, nose and face oval contours
 * and Charbaby's bilateral cheek and jaw pairs:
 * https://github.com/google-ai-edge/mediapipe/blob/c2dfc22b/mediapipe/python/solutions/face_mesh_connections.py
 * https://github.com/directed-games/charbaby/blob/047e164/src/charbaby/stages/features.py
 */
export function fitPhotoFace(
  head: IAutoMovieHumanHeadIdentity, face: IPhotoFace, mmPerPixel?: number, model?: IFaceModel,
): IPhotoFaceFit {
  const estimates: IPhotoFaceEstimate[] = [];
  function chord(a: number, b: number): number {
    const p: IPhotoFacePoint | undefined = face.points[a];
    const q: IPhotoFacePoint | undefined = face.points[b];
    return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : NaN;
  }

  const cheeks: number = chord(234, 454);
  const scale: number = mmPerPixel ?? head.faceWidth / cheeks;
  if (!(scale > 0 && Number.isFinite(scale))) return { head, estimates };
  const corrections: (number | null)[] | null | undefined = model && predictFaceFit(model, face);

  function corrected(index: number, min: number, max: number): number | undefined {
    const pixels: number | null | undefined = corrections?.[index];
    if (pixels === undefined || pixels === null) return undefined;
    const value: number = pixels * scale;
    if (!(value >= min && value <= max)) return undefined;
    estimates.push({ field: FACE_AXES[index], value, learned: true });
    return value;
  }

  // Use the Human field domains. A clipped value would invent a measurement.
  function span(field: string, pixels: number, min: number, max: number, baseline: number): number {
    const value: number = pixels * scale;
    if (!(value >= min && value <= max)) return baseline;
    estimates.push({ field, value });
    return value;
  }
  const { eyePair, mouth, nose } = head.face;
  const upperLipHeight: number | undefined = corrected(4, 8, 40);
  const upperFacialHeight: number | undefined = corrected(5, 40, 120);
  return {
    head: {
      ...head,
      ...(upperLipHeight === undefined ? {} : { upperLipHeight }),
      ...(upperFacialHeight === undefined ? {} : { upperFacialHeight }),
      faceWidth: mmPerPixel === undefined ? head.faceWidth : span("faceWidth", cheeks, 50, 200, head.faceWidth),
      mandibularWidth: span("mandibularWidth", chord(172, 397), 40, 180, head.mandibularWidth),
      face: {
        ...head.face,
        intercanthalWidth: span("face.intercanthalWidth", chord(133, 362), 10, 60, head.face.intercanthalWidth),
        eyePair: {
          left: {
            palpebralFissureLength: corrected(0, 10, 50) ?? span("face.eyePair.left.palpebralFissureLength", chord(362, 263), 10, 50,
              eyePair.left.palpebralFissureLength),
            palpebralFissureHeight: span("face.eyePair.left.palpebralFissureHeight", chord(386, 374), 3, 20,
              eyePair.left.palpebralFissureHeight),
          },
          right: {
            palpebralFissureLength: corrected(1, 10, 50) ?? span("face.eyePair.right.palpebralFissureLength", chord(133, 33), 10, 50,
              eyePair.right.palpebralFissureLength),
            palpebralFissureHeight: span("face.eyePair.right.palpebralFissureHeight", chord(159, 145), 3, 20,
              eyePair.right.palpebralFissureHeight),
          },
        },
        nose: {
          ...nose,
          width: span("face.nose.width", chord(98, 327), 10, 70, nose.width),
          height: corrected(3, 15, 90) ?? nose.height,
        },
        mouth: {
          width: span("face.mouth.width", chord(61, 291), 15, 90, mouth.width),
          upperVermilionHeight: span("face.mouth.upperVermilionHeight", chord(0, 13), 1, 25, mouth.upperVermilionHeight),
          lowerVermilionHeight: corrected(2, 1, 25) ??
            span("face.mouth.lowerVermilionHeight", chord(14, 17), 1, 25, mouth.lowerVermilionHeight),
        },
      },
    },
    estimates,
  };
}
