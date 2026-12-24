import type { IFaceSiteTable } from "../photo-runtime/face-fit/IFaceSiteTable";

/**
 * The sites of the face chords on the HM08 mesh, by vertex.
 *
 * Use the vertex definitions in packages/human/src/executable/convertHumanFaceUnits.ts
 * and its generated mirror indices in HUMAN_FACE_UNITS_HM08.ts. No HD triangle
 * indices are involved.
 */
export const HM08_FACE_SITES: IFaceSiteTable = {
  outerLeft: [6807],
  outerRight: [23],
  innerLeft: [6855],
  innerRight: [71],
  mouthLeft: [7204],
  mouthRight: [444],
  nasion: [132],
  subnasale: [5072],
  stomion: [474, 493],
  lowerVermilion: [492],
};
