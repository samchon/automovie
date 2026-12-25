import type { IPhotoPart } from "./IPhotoPart";

const ACROSS: readonly [number, number, number] = [1, 0, 0];
const UPRIGHT: readonly [number, number, number] = [0, 1, 0];

/**
 * The human face of a neutral portrait, measured into the fields of a head.
 *
 * The shape is `procrustes_landmark_basis` with the positions of
 * `canonical_mesh`, in centimetres, copied from
 * geometry_pipeline_metadata_landmarks.pbtxt at google-ai-edge/mediapipe
 * c2dfc22bda174386a193cb22a4db8145df602454. Copyright 2020 The MediaPipe
 * Authors, Apache License 2.0:
 * https://github.com/google-ai-edge/mediapipe/blob/c2dfc22bda174386a193cb22a4db8145df602454/mediapipe/modules/face_geometry/data/geometry_pipeline_metadata_landmarks.pbtxt
 *
 * Both ends of a mirrored pair share a depth, so its length runs across the
 * face. On the canonical face, reading a fissure across the face shortens it by
 * 0.65 mm and reading the lid opening and the lower vermilion upright by 0.08
 * and 0.10 mm. Each is less than the 1.6 mm by which annotators place one
 * vertex. The upper vermilion leans forward: 9.6 mm of it rise by 5.9 mm.
 *
 * The heights from the nasion and the subnasale lean by an amount that differs
 * between faces, so only a correction model reads them.
 *
 * The largest tilt is the pose tolerance of the general-purpose face image
 * profile in ISO/IEC 39794-5, Annex D.
 *
 * Eleven trained annotators placed the same vertices 2.56% of the distance
 * between the eye centres apart on average (Kartynnik et al., Real-time Facial
 * Surface Geometry from Monocular Video on Mobile GPUs, arXiv:1907.06724,
 * section 6). Touching lips can therefore read apart by that much at each
 * margin. The widest pair decides, as in `MouthClosed` of OFIQ, the reference
 * implementation of ISO/IEC 29794-5 (BSI-OFIQ/OFIQ-Project
 * f903e59e2fe1ac48418d253da8c17592464161d2, MIT). Parted lips also move the
 * nose wings and the lids.
 */
export const HUMAN_PHOTO_FACE: IPhotoPart<"lips"> = {
  shape: {
    noseTip: { position: [0, -0.46317, 7.58658], weight: 0.070909939706326 },
    noseBridge: { position: [0, 2.473255, 5.788627], weight: 0.032100144773722 },
    foreheadTop: {
      position: [0, 8.261778, 4.481535],
      weight: 0.008446550928056,
    },
    outerRight: {
      position: [-4.445859, 2.663991, 3.173422],
      weight: 0.058724168688059,
    },
    foreheadCornerRight: {
      position: [-6.279331, 6.615427, 1.42585],
      weight: 0.007667080033571,
    },
    foreheadEdgeRight: {
      position: [-3.523964, 8.005976, 3.729163],
      weight: 0.009078059345484,
    },
    underEyeOuterRight: {
      position: [-5.258659, 0.945811, 2.974312],
      weight: 0.009791937656701,
    },
    underEyeInnerRight: {
      position: [-3.300681, 0.861641, 3.872784],
      weight: 0.014565368182957,
    },
    noseRootRight: {
      position: [-1.820731, 1.467954, 4.224124],
      weight: 0.018591361120343,
    },
    templeRight: {
      position: [-7.743095, 2.364999, -2.005167],
      weight: 0.005197994410992,
    },
    alarCreaseRight: {
      position: [-1.785794, -0.978284, 4.85047],
      weight: 0.120625205338001,
    },
    jawRearRight: {
      position: [-7.270895, -2.890917, -2.252455],
      weight: 0.005560018587857,
    },
    innerRight: {
      position: [-1.856432, 2.585245, 3.757904],
      weight: 0.05328618362546,
    },
    jawBodyRight: {
      position: [-5.085276, -7.17859, 0.714711],
      weight: 0.066890455782413,
    },
    orbitRimRight: {
      position: [-6.407571, 2.236021, 1.560843],
      weight: 0.014816547743976,
    },
    cheekSideRight: {
      position: [-6.234883, -1.94443, 1.663542],
      weight: 0.014262833632529,
    },
    noseFlankRight: {
      position: [-1.246815, 0.230297, 5.681036],
      weight: 0.025462191551924,
    },
    cheekFrontRight: {
      position: [-3.832928, -1.537326, 4.137731],
      weight: 0.047252278774977,
    },
    outerLeft: {
      position: [4.445859, 2.663991, 3.173422],
      weight: 0.058724168688059,
    },
    foreheadCornerLeft: {
      position: [6.279331, 6.615427, 1.42585],
      weight: 0.007667080033571,
    },
    foreheadEdgeLeft: {
      position: [3.523964, 8.005976, 3.729163],
      weight: 0.009078059345484,
    },
    underEyeOuterLeft: {
      position: [5.258659, 0.945811, 2.974312],
      weight: 0.009791937656701,
    },
    underEyeInnerLeft: {
      position: [3.300681, 0.861641, 3.872784],
      weight: 0.014565368182957,
    },
    noseRootLeft: {
      position: [1.820731, 1.467954, 4.224124],
      weight: 0.018591361120343,
    },
    templeLeft: {
      position: [7.743095, 2.364999, -2.005167],
      weight: 0.005197994410992,
    },
    alarCreaseLeft: {
      position: [1.785794, -0.978284, 4.85047],
      weight: 0.120625205338001,
    },
    jawRearLeft: {
      position: [7.270895, -2.890917, -2.252455],
      weight: 0.005560018587857,
    },
    innerLeft: {
      position: [1.856432, 2.585245, 3.757904],
      weight: 0.05328618362546,
    },
    jawBodyLeft: {
      position: [5.085276, -7.17859, 0.714711],
      weight: 0.066890455782413,
    },
    orbitRimLeft: {
      position: [6.407571, 2.236021, 1.560843],
      weight: 0.014816547743976,
    },
    cheekSideLeft: {
      position: [6.234883, -1.94443, 1.663542],
      weight: 0.014262833632529,
    },
    noseFlankLeft: {
      position: [1.246815, 0.230297, 5.681036],
      weight: 0.025462191551924,
    },
    cheekFrontLeft: {
      position: [3.832928, -1.537326, 4.137731],
      weight: 0.047252278774977,
    },
  },
  tiltDegrees: 5,
  frontOnly: true,
  scale: "faceWidth",
  conditions: {
    lips: {
      pairs: Array.from(
        { length: 9 },
        (_: unknown, i: number): [string, string] => [
          `lipUpper${i + 1}`,
          `lipLower${i + 1}`,
        ],
      ),
      unit: ["eyeRight", "eyeLeft"],
      maximum: 2 * 0.0256,
    },
  },
  spans: [
    {
      field: "faceWidth",
      from: ["zygionRight"],
      to: ["zygionLeft"],
      direction: ACROSS,
    },
    {
      field: "mandibularWidth",
      from: ["gonionRight"],
      to: ["gonionLeft"],
      direction: ACROSS,
    },
    {
      field: "upperLipHeight",
      from: ["stomion"],
      to: ["subnasale"],
      direction: UPRIGHT,
      conditions: ["lips"],
      corrected: true,
    },
    {
      field: "upperFacialHeight",
      from: ["stomion"],
      to: ["nasion"],
      direction: UPRIGHT,
      conditions: ["lips"],
      corrected: true,
    },
    {
      field: "face.intercanthalWidth",
      from: ["innerRight"],
      to: ["innerLeft"],
      direction: ACROSS,
    },
    {
      field: "face.eyePair.left.palpebralFissureLength",
      from: ["innerLeft"],
      to: ["outerLeft"],
      direction: ACROSS,
    },
    {
      field: "face.eyePair.left.palpebralFissureHeight",
      from: ["lidLowerLeft"],
      to: ["lidUpperLeft"],
      direction: UPRIGHT,
      conditions: ["lips"],
    },
    {
      field: "face.eyePair.right.palpebralFissureLength",
      from: ["outerRight"],
      to: ["innerRight"],
      direction: ACROSS,
    },
    {
      field: "face.eyePair.right.palpebralFissureHeight",
      from: ["lidLowerRight"],
      to: ["lidUpperRight"],
      direction: UPRIGHT,
      conditions: ["lips"],
    },
    {
      field: "face.nose.width",
      direction: ACROSS,
      conditions: ["lips"],
      from: [
        "alarRight1",
        "alarRight2",
        "alarRight3",
        "alarRight4",
        "alarRight5",
        "alarRight6",
      ],
      to: [
        "alarLeft1",
        "alarLeft2",
        "alarLeft3",
        "alarLeft4",
        "alarLeft5",
        "alarLeft6",
      ],
    },
    {
      field: "face.nose.height",
      from: ["subnasale"],
      to: ["nasion"],
      direction: UPRIGHT,
      conditions: ["lips"],
      corrected: true,
    },
    {
      field: "face.mouth.width",
      from: ["mouthRight"],
      to: ["mouthLeft"],
      direction: ACROSS,
      conditions: ["lips"],
    },
    {
      field: "face.mouth.upperVermilionHeight",
      from: ["lipUpper5"],
      to: ["upperVermilion"],
      direction: [0, 5.9, Math.sqrt(9.6 * 9.6 - 5.9 * 5.9)],
      conditions: ["lips"],
    },
    {
      field: "face.mouth.lowerVermilionHeight",
      from: ["lowerVermilion"],
      to: ["lipLower5"],
      direction: UPRIGHT,
      conditions: ["lips"],
    },
  ],
};
