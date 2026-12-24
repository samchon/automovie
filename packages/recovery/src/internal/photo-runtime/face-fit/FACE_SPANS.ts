import type { IFaceSpanTable } from "./IFaceSpanTable";

/**
 * The front-view chords a face correction can read, by the head field each one
 * measures.
 *
 * Left and right always refer to the subject. Stomion is the midline contact
 * between the two inner lip margins on a closed mouth. A correction model names
 * the chords it reads and the ones it corrects, so another model can use any
 * part of this table, and a new chord is a new row.
 */
export const FACE_SPANS: IFaceSpanTable = {
  unit: ["outerLeft", "outerRight"],
  spans: {
    "face.eyePair.left.palpebralFissureLength": ["innerLeft", "outerLeft"],
    "face.eyePair.right.palpebralFissureLength": ["innerRight", "outerRight"],
    "face.mouth.lowerVermilionHeight": ["stomion", "lowerVermilion"],
    "face.nose.height": ["nasion", "subnasale"],
    upperLipHeight: ["subnasale", "stomion"],
    upperFacialHeight: ["nasion", "stomion"],
    "face.intercanthalWidth": ["innerLeft", "innerRight"],
    "face.mouth.width": ["mouthLeft", "mouthRight"],
  },
};
