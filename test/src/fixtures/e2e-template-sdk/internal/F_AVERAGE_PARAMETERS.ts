import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * The average woman of the ANSUR 1988 boundary population, for the `f-average`
 * capture subject: `HumanPopulation.params(end)` of the motions package's
 * capture harness, rounded to a hundredth.
 */
export const F_AVERAGE_PARAMETERS: IAutoMovieHumanParameters = {
  body: {
    anatomy: {
      sex: "female",
      bodyFatPercentage: 28.63,
      inseam: 710.76,
      stature: 1629.37,
      biacromialBreadth: 362.58,
      chestCircumference: 906.66,
      bustPointWidth: 184.76,
      underbustCircumference: 769.35,
      backNeckToWaist: 367.32,
      sideNeckToBustPoint: 267.88,
      waistCircumference: 725.09,
      hipCircumference: 966.49,
      neckBaseCircumference: 346.1,
      neckCircumference: 315.62,
      upperArmLength: 311.87,
      forearmLength: 243.44,
      elbowCircumference: 238.2,
      wristCircumference: 151.2,
      thighCircumference: 579.95,
      kneeCircumference: 365.03,
      calfCircumference: 352.25,
      handCircumference: 186.13,
      upperArmCircumference: 268.79,
      forearmCircumference: 238.42,
    },
  },
  head: {
    length: 187.21,
    cephalicIndex: 77.15,
    circumference: 546.2,
    height: 223.89,
    faceHeight: 118.59,
    faceWidth: 131.28,
    mandibularWidth: 96.99,
    minimumFrontalWidth: 105.49,
    mouthOpening: 50.5,
    mandibularLaterotrusion: 10.3,
    face: {
      eyePair: {
        left: { palpebralFissureLength: 27.8, palpebralFissureHeight: 11.63 },
        right: { palpebralFissureLength: 27.8, palpebralFissureHeight: 11.63 },
      },
      intercanthalWidth: 31.3,
      nose: { width: 32.6, height: 54.7, protrusion: 20.2 },
      mouth: {
        width: 48.09,
        upperVermilionHeight: 7.4,
        lowerVermilionHeight: 8.5,
      },
    },
    earPair: {
      left: { length: 59.76, breadth: 27.4, protrusion: 21.82 },
      right: { length: 59.76, breadth: 27.4, protrusion: 21.82 },
    },
  },
  extremities: {
    hands: {
      left: {
        handLength: 180.45,
        palmLength: 108.31,
        handBreadth: 79.4,
        thumbLength: 63.34,
      },
      right: {
        handLength: 180.45,
        palmLength: 108.31,
        handBreadth: 79.4,
        thumbLength: 63.34,
      },
    },
    feet: {
      left: { footLength: 244.36, footBreadth: 89.66, ankleHeight: 60.62 },
      right: { footLength: 244.36, footBreadth: 89.66, ankleHeight: 60.62 },
    },
  },
};
