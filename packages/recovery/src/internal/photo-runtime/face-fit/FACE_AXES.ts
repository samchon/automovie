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
