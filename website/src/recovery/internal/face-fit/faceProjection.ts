/**
 * Matching front-view chords on HM08 and MediaPipe. Each output uses its own
 * chord as the scale. The remaining ratios condition the correction on shape.
 * Left and right always refer to the subject. Stomion is the midline contact
 * between the two inner lip margins on a closed mouth.
 */
export const FACE_AXES = [
  "face.eyePair.left.palpebralFissureLength",
  "face.eyePair.right.palpebralFissureLength",
  "face.mouth.lowerVermilionHeight",
  "face.nose.height",
  "upperLipHeight",
  "upperFacialHeight",
] as const;

export const FACE_INPUTS = [...FACE_AXES, "face.intercanthalWidth", "face.mouth.width"] as const;

export interface IPoint {
  x: number;
  y: number;
  depth: number;
}

export interface IFaceSites {
  outerLeft: IPoint;
  outerRight: IPoint;
  innerLeft: IPoint;
  innerRight: IPoint;
  mouthLeft: IPoint;
  mouthRight: IPoint;
  lip: IPoint;
  contact: IPoint;
  root: IPoint;
  base: IPoint;
}

export interface IProjection {
  inputs: number[];
  spans: number[];
}

/** Divide by the outer eye span to remove translation, roll and uniform scale. */
export function faceProjection(s: IFaceSites, spatial = false): IProjection | null {
  function distance(a: IPoint, b: IPoint): number {
    return Math.hypot(a.x - b.x, a.y - b.y, spatial ? a.depth - b.depth : 0);
  }
  const width = distance(s.outerLeft, s.outerRight);
  const spans = [
    distance(s.innerLeft, s.outerLeft), distance(s.innerRight, s.outerRight),
    distance(s.contact, s.lip), distance(s.root, s.base),
    distance(s.base, s.contact), distance(s.root, s.contact),
    distance(s.innerLeft, s.innerRight), distance(s.mouthLeft, s.mouthRight),
  ];
  const inputs = spans.map(value => value / width);
  return inputs.every(x => x > 0 && Number.isFinite(x)) ? { inputs, spans } : null;
}
