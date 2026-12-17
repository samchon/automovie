export { FACE_AXES } from "./FACE_AXES";
export { FACE_INPUTS } from "./FACE_INPUTS";
import type { IPoint } from "./IPoint";
export type { IPoint } from "./IPoint";
import type { IFaceSites } from "./IFaceSites";
export type { IFaceSites } from "./IFaceSites";
import type { IProjection } from "./IProjection";
export type { IProjection } from "./IProjection";

/** Divide by the outer eye span to remove translation, roll and uniform scale. */
export function faceProjection(
  s: IFaceSites,
  spatial = false,
): IProjection | null {
  function distance(a: IPoint, b: IPoint): number {
    return Math.hypot(a.x - b.x, a.y - b.y, spatial ? a.depth - b.depth : 0);
  }
  const width = distance(s.outerLeft, s.outerRight);
  const spans = [
    distance(s.innerLeft, s.outerLeft),
    distance(s.innerRight, s.outerRight),
    distance(s.contact, s.lip),
    distance(s.root, s.base),
    distance(s.base, s.contact),
    distance(s.root, s.contact),
    distance(s.innerLeft, s.innerRight),
    distance(s.mouthLeft, s.mouthRight),
  ];
  const inputs = spans.map((value) => value / width);
  return inputs.every((x) => x > 0 && Number.isFinite(x))
    ? { inputs, spans }
    : null;
}
