import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IPhotoFaceEstimate } from "../../photo/fit/IPhotoFaceEstimate";
import type { IPhotoFaceFit } from "../../photo/fit/IPhotoFaceFit";
import type { IPhotoFaceOmission } from "../../photo/fit/IPhotoFaceOmission";
import type { IPhotoFaceScale } from "../../photo/fit/IPhotoFaceScale";
import type { PhotoFaceOmissionReason } from "../../photo/fit/PhotoFaceOmissionReason";
import type { IPhotoFace } from "../../photo/runtime/structures/IPhotoFace";
import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import type { IFaceModel } from "../photo-runtime/face-fit/faceModel";
import { FACE_AXES } from "../photo-runtime/face-fit/faceProjection";
import { predictFaceFit } from "../photo-runtime/face-fit/predictFaceFit";
import type { IPhotoFacePoseFit } from "./IPhotoFacePoseFit";
import { PHOTO_ALAR_OUTLINES } from "./PHOTO_ALAR_OUTLINES";
import { PHOTO_FRONTAL_DEGREES } from "./PHOTO_FRONTAL_DEGREES";
import { PHOTO_LIP_CONTACT } from "./PHOTO_LIP_CONTACT";
import { estimatePhotoFacePose } from "./estimatePhotoFacePose";
import { measurePhotoLipGap } from "./measurePhotoLipGap";

/**
 * Estimate head fields from Face Mesh landmarks under the checks fitPhotoFace
 * lists.
 *
 * Eye, lip and face-oval sites follow the `FACEMESH_*` sets of
 * mediapipe/python/solutions/face_mesh_connections.py at google-ai-edge/mediapipe
 * c2dfc22bda174386a193cb22a4db8145df602454: eye corners 33, 133, 362 and 263,
 * lid midpoints 159, 145, 386 and 374, outer lip corners 61 and 291, outer lip
 * midpoints 0 and 17, and inner lip midpoints 13 and 14. Alare, the most
 * lateral point of each alar contour, is the outline vertex farthest along the
 * face's transverse axis on each side of `FACEMESH_NOSE`. On MediaPipe's
 * canonical face, the face oval turns most between cheek and chin at 172 and
 * 397, which serve as gonia, and 234 and 454, 19 mm below the eye corners,
 * serve as zygia.
 *
 * A frontal chord measures a three-dimensional field when its endpoints share
 * a depth. Mirrored pairs do. On the canonical face, projection shortens the
 * fissure length by 0.65 mm, the opening by 0.08 mm and the lower vermilion
 * by 0.10 mm. Each is less than the 1.6 mm by which annotators place one
 * vertex, 2.56% of that face's 63 mm interocular distance (PHOTO_LIP_CONTACT).
 * Projection shortens the upper vermilion from 9.6 to 5.9 mm, so that field is
 * never estimated.
 *
 * The transverse factor is the photo length of the face's unit transverse
 * axis. Dividing a mirrored pair's chord by it restores the frontal chord
 * exactly under orthography; the fissure lengths share it to first order.
 * Vertical chords keep the cosine of the pitch, at most 0.4% at the frontal
 * limit.
 */
export function fitPhotoPortrait(
  head: IAutoMovieHumanHeadIdentity, face: IPhotoFace, mmPerPixel: number | undefined, model: IFaceModel | undefined,
): IPhotoFaceFit {
  const points: IPhotoFacePoint[] = face.points;
  function chord(a: number, b: number): number {
    const p: IPhotoFacePoint | undefined = points[a];
    const q: IPhotoFacePoint | undefined = points[b];
    return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : NaN;
  }

  const fitted: IPhotoFacePoseFit | null = estimatePhotoFacePose(points);
  const r00: number = fitted ? fitted.rotation[0][0] : NaN;
  const r10: number = fitted ? fitted.rotation[1][0] : NaN;
  const transverse: number = Math.hypot(r00, r10);
  const frontal: boolean = fitted !== null && Math.abs(fitted.pose.yaw) <= PHOTO_FRONTAL_DEGREES &&
    Math.abs(fitted.pose.pitch) <= PHOTO_FRONTAL_DEGREES;
  const lipGap: number | null = measurePhotoLipGap(points);
  const closed: boolean = lipGap !== null && lipGap <= PHOTO_LIP_CONTACT;
  const cheeks: number = chord(234, 454) / transverse;
  const implied: number = head.faceWidth / cheeks;
  const scale: IPhotoFaceScale | null = mmPerPixel !== undefined
    ? mmPerPixel > 0 && Number.isFinite(mmPerPixel)
      ? { type: "measured", mmPerPixel }
      : null
    : implied > 0 && Number.isFinite(implied)
      ? { type: "assumed", faceWidth: head.faceWidth, mmPerPixel: implied }
      : null;

  const estimates: IPhotoFaceEstimate[] = [];
  const omissions: IPhotoFaceOmission[] = [];
  function omit(field: string, reason: PhotoFaceOmissionReason): undefined {
    omissions.push({ field, reason });
    return undefined;
  }
  function blocked(lips: boolean): PhotoFaceOmissionReason | null {
    if (!frontal) return "view";
    if (lips && !closed) return "lips";
    return scale === null ? "scale" : null;
  }

  // Every model input conditions on the closed mouth, so the model runs only after all its checks pass.
  const corrections: (number | null)[] | null = model && blocked(true) === null
    ? predictFaceFit(model, face)
    : null;
  function correction(
    index: number,
    min: number,
    max: number,
  ): number | undefined {
    const pixels: number | null | undefined = corrections?.[index];
    if (pixels === undefined || pixels === null) return undefined;
    const value: number = pixels * scale!.mmPerPixel /
      (index < 2 ? transverse : 1);
    return value >= min && value <= max ? value : undefined;
  }
  function learned(
    index: number,
    min: number,
    max: number,
  ): number | undefined {
    if (!model?.enabled[index]) return undefined;
    const field: string = FACE_AXES[index]!;
    const reason: PhotoFaceOmissionReason | null = blocked(true);
    if (reason !== null) return omit(field, reason);
    if (corrections === null) return omit(field, "landmarks");
    const value: number | undefined = correction(index, min, max);
    if (value === undefined) return omit(field, "domain");
    estimates.push({ field, value, learned: true });
    return value;
  }
  function span(
    field: string, lips: boolean, pixels: () => number, min: number, max: number, corrected?: number,
  ): number | undefined {
    const reason: PhotoFaceOmissionReason | null = blocked(lips);
    if (reason !== null) return omit(field, reason);
    if (corrected !== undefined) {
      estimates.push({ field, value: corrected, learned: true });
      return corrected;
    }
    const length: number = pixels();
    if (!Number.isFinite(length)) return omit(field, "landmarks");
    const value: number = length * scale!.mmPerPixel;
    if (!(value >= min && value <= max)) return omit(field, "domain");
    estimates.push({ field, value });
    return value;
  }
  function alare(
    outline: readonly number[],
    side: number,
  ): IPhotoFacePoint | undefined {
    let best: IPhotoFacePoint | undefined;
    let extent: number = -Infinity;
    for (const index of outline) {
      const point: IPhotoFacePoint | undefined = points[index];
      if (!point) return undefined;
      // Photo rows run down, so the transverse axis is (r00, -r10).
      const lateral: number = side * (point.x * r00 - point.y * r10);
      if (!Number.isFinite(lateral)) return undefined;
      if (lateral > extent) {
        extent = lateral;
        best = point;
      }
    }
    return best;
  }
  function alarWidth(): number {
    const right: IPhotoFacePoint | undefined = alare(
      PHOTO_ALAR_OUTLINES[0],
      -1,
    );
    const left: IPhotoFacePoint | undefined = alare(PHOTO_ALAR_OUTLINES[1], 1);
    return right && left
      ? Math.hypot(right.x - left.x, right.y - left.y) / transverse
      : NaN;
  }

  const faceWidth: number | undefined =
    mmPerPixel === undefined
      ? undefined
      : span("faceWidth", false, () => cheeks, 50, 200);
  const mandibularWidth: number | undefined =
    span("mandibularWidth", false, () => chord(172, 397) / transverse, 40, 180);
  const upperLipHeight: number | undefined = learned(4, 8, 40);
  const upperFacialHeight: number | undefined = learned(5, 40, 120);
  const intercanthalWidth: number | undefined =
    span(
      "face.intercanthalWidth",
      false,
      () => chord(133, 362) / transverse,
      10,
      60,
    );
  const leftLength: number | undefined = span(
    "face.eyePair.left.palpebralFissureLength",
    false,
    () => chord(362, 263) / transverse,
    10,
    50,
    correction(0, 10, 50),
  );
  const leftHeight: number | undefined =
    span(
      "face.eyePair.left.palpebralFissureHeight",
      true,
      () => chord(386, 374),
      3,
      20,
    );
  const rightLength: number | undefined = span(
    "face.eyePair.right.palpebralFissureLength",
    false,
    () => chord(133, 33) / transverse,
    10,
    50,
    correction(1, 10, 50),
  );
  const rightHeight: number | undefined =
    span(
      "face.eyePair.right.palpebralFissureHeight",
      true,
      () => chord(159, 145),
      3,
      20,
    );
  const noseWidth: number | undefined = span(
    "face.nose.width",
    true,
    alarWidth,
    10,
    70,
  );
  const noseHeight: number | undefined = learned(3, 15, 90);
  const mouthWidth: number | undefined = span(
    "face.mouth.width",
    true,
    () => chord(61, 291) / transverse,
    15,
    90,
  );
  omit("face.mouth.upperVermilionHeight", "depth");
  const lowerVermilionHeight: number | undefined = span(
    "face.mouth.lowerVermilionHeight",
    true,
    () => chord(14, 17),
    1,
    25,
    correction(2, 1, 25),
  );

  const { eyePair, mouth, nose } = head.face;
  return {
    head: {
      ...head,
      ...(upperLipHeight === undefined ? {} : { upperLipHeight }),
      ...(upperFacialHeight === undefined ? {} : { upperFacialHeight }),
      faceWidth: faceWidth ?? head.faceWidth,
      mandibularWidth: mandibularWidth ?? head.mandibularWidth,
      face: {
        ...head.face,
        intercanthalWidth: intercanthalWidth ?? head.face.intercanthalWidth,
        eyePair: {
          left: {
            palpebralFissureLength: leftLength ?? eyePair.left.palpebralFissureLength,
            palpebralFissureHeight: leftHeight ?? eyePair.left.palpebralFissureHeight,
          },
          right: {
            palpebralFissureLength: rightLength ?? eyePair.right.palpebralFissureLength,
            palpebralFissureHeight: rightHeight ?? eyePair.right.palpebralFissureHeight,
          },
        },
        nose: {
          ...nose,
          width: noseWidth ?? nose.width,
          height: noseHeight ?? nose.height,
        },
        mouth: {
          width: mouthWidth ?? mouth.width,
          upperVermilionHeight: mouth.upperVermilionHeight,
          lowerVermilionHeight: lowerVermilionHeight ?? mouth.lowerVermilionHeight,
        },
      },
    },
    estimates,
    scale,
    pose: fitted?.pose ?? null,
    lipGap,
    omissions,
  };
}
