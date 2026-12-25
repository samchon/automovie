import type { IFaceSiteTable } from "../photo-runtime/face-fit/IFaceSiteTable";

/**
 * The sites of the face chords on the HM08 mesh, by vertex.
 *
 * The numbers count the vertices of MakeHuman's base mesh, and each side holds the mirror vertices
 * of the other. No HD triangle indices are involved.
 *
 * @reference [MakeHuman](https://github.com/makehumancommunity/makehuman): the vertices
 * of its base mesh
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
