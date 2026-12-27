import type { IFaceSiteTable } from "../../src/internal/photo-runtime/face-fit/IFaceSiteTable";

/**
 * The sites of the face chords on the CC0 HM08 base mesh, by vertex.
 *
 * The numbers count the vertices of the HM08 base mesh, and each side holds the
 * mirror vertices of the other. No HD triangle indices are involved.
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
