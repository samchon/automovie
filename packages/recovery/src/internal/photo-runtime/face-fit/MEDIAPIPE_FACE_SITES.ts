import type { IFaceSiteTable } from "./IFaceSiteTable";

/**
 * The named sites of a face in the points of MediaPipe's Face Mesh. Another
 * detector needs a table of its own and nothing else.
 *
 * Eye corners, lids, lip margins, nose wings and the face outline follow the
 * `FACEMESH_*` sets of mediapipe/python/solutions/face_mesh_connections.py at
 * google-ai-edge/mediapipe c2dfc22bda174386a193cb22a4db8145df602454. The lip
 * margins pair the points at the same place along the mouth; the shared corners
 * are left out. The outline turns most between cheek and chin at the gonia. The
 * zygia lie 19 mm below the eye corners on the canonical face.
 *
 * Nasion (8) and subnasale (2) follow the landmark list in
 * [3D Facial Normotypes](https://pmc.ncbi.nlm.nih.gov/articles/PMC13666107/).
 * Stomion averages both inner lip margins and an eye's centre its two corners.
 * These are detector proxies, with no observed depth or confidence of their own.
 *
 * @reference [MediaPipe](https://github.com/google-ai-edge/mediapipe): the points of
 * its face contours
 */
export const MEDIAPIPE_FACE_SITES: IFaceSiteTable = {
  outerLeft: [263],
  outerRight: [33],
  innerLeft: [362],
  innerRight: [133],
  eyeLeft: [263, 362],
  eyeRight: [33, 133],
  lidUpperLeft: [386],
  lidLowerLeft: [374],
  lidUpperRight: [159],
  lidLowerRight: [145],
  zygionLeft: [454],
  zygionRight: [234],
  gonionLeft: [397],
  gonionRight: [172],
  mouthLeft: [291],
  mouthRight: [61],
  nasion: [8],
  subnasale: [2],
  stomion: [13, 14],
  upperVermilion: [0],
  lowerVermilion: [17],
  lipUpper1: [191],
  lipUpper2: [80],
  lipUpper3: [81],
  lipUpper4: [82],
  lipUpper5: [13],
  lipUpper6: [312],
  lipUpper7: [311],
  lipUpper8: [310],
  lipUpper9: [415],
  lipLower1: [95],
  lipLower2: [88],
  lipLower3: [178],
  lipLower4: [87],
  lipLower5: [14],
  lipLower6: [317],
  lipLower7: [402],
  lipLower8: [318],
  lipLower9: [324],
  alarRight1: [98],
  alarRight2: [64],
  alarRight3: [48],
  alarRight4: [115],
  alarRight5: [220],
  alarRight6: [45],
  alarLeft1: [327],
  alarLeft2: [294],
  alarLeft3: [278],
  alarLeft4: [344],
  alarLeft5: [440],
  alarLeft6: [275],
  noseTip: [4],
  noseBridge: [6],
  foreheadTop: [10],
  foreheadCornerRight: [54],
  foreheadEdgeRight: [67],
  underEyeOuterRight: [117],
  underEyeInnerRight: [119],
  noseRootRight: [121],
  templeRight: [127],
  alarCreaseRight: [129],
  jawRearRight: [132],
  jawBodyRight: [136],
  orbitRimRight: [143],
  cheekSideRight: [147],
  noseFlankRight: [198],
  cheekFrontRight: [205],
  foreheadCornerLeft: [284],
  foreheadEdgeLeft: [297],
  underEyeOuterLeft: [346],
  underEyeInnerLeft: [348],
  noseRootLeft: [350],
  templeLeft: [356],
  alarCreaseLeft: [358],
  jawRearLeft: [361],
  jawBodyLeft: [365],
  orbitRimLeft: [372],
  cheekSideLeft: [376],
  noseFlankLeft: [420],
  cheekFrontLeft: [425],
};
