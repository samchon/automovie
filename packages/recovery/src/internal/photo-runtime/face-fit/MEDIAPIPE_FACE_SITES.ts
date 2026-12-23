import type { IFaceSiteTable } from "./IFaceSiteTable";

/**
 * MediaPipe Face Mesh proxies for the sites of the face chords.
 *
 * Nasion (8) and subnasale (2) follow the landmark list in
 * [3D Facial Normotypes](https://pmc.ncbi.nlm.nih.gov/articles/PMC13666107/).
 * Eye corners and vermilion follow the same contour endpoints as fitPhotoFace.
 * Stomion averages both inner lip margins. These are detector proxies, with no
 * observed depth or confidence of their own.
 */
export const MEDIAPIPE_FACE_SITES: IFaceSiteTable = {
  outerLeft: [263],
  outerRight: [33],
  innerLeft: [362],
  innerRight: [133],
  mouthLeft: [291],
  mouthRight: [61],
  nasion: [8],
  subnasale: [2],
  stomion: [13, 14],
  lowerVermilion: [17],
};
