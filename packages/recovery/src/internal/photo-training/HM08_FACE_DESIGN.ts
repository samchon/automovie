import { FACE_SPANS } from "../photo-runtime/face-fit/FACE_SPANS";
import { HM08_FACE_SITES } from "./HM08_FACE_SITES";
import type { IFaceDesign } from "./IFaceDesign";

/**
 * The design of the packaged face correction.
 *
 * The modifiers are the CC0 signed pairs in MPFB2 d9648f3 targets/target.json.
 * Two of the measured chords only condition the correction: mirrored ends share
 * a depth, so projection does not shorten them.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2): the signed pairs of
 * its face targets
 */
export const HM08_FACE_DESIGN: IFaceDesign = {
  seed: "face-v1",
  modifiers: [
    "eyes/l-eye-scale",
    "eyes/r-eye-scale",
    "mouth/mouth-scale-horiz",
    "mouth/mouth-lowerlip-height",
    "nose/nose-scale-vert",
    "nose/nose-scale-depth",
  ],
  sites: HM08_FACE_SITES,
  inputs: Object.keys(FACE_SPANS.spans),
  axes: [
    "face.eyePair.left.palpebralFissureLength",
    "face.eyePair.right.palpebralFissureLength",
    "face.mouth.lowerVermilionHeight",
    "face.nose.height",
    "upperLipHeight",
    "upperFacialHeight",
  ],
  penalty: 1,
};
