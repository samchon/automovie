import type { IMotionHumanPerson } from "./IMotionHumanPerson";

/**
 * `m-average`, the average man (1.76 m), of the ANSUR 1988 boundary population:
 * the Human parameters (millimetres, rounded to a hundredth) and the surveyed
 * mass (kilograms) of `HumanPopulation.subject(end)` of the motions package's
 * capture harness for this end of its sweep.
 */
export const M_AVERAGE: IMotionHumanPerson = {
  mass: 78.36467405880832,
  params: {
    body: {
      anatomy: {
        sex: "male",
        bodyFatPercentage: 20.56,
        inseam: 770.21,
        stature: 1755.81,
        biacromialBreadth: 396.9,
        chestCircumference: 990.59,
        bustPointWidth: 215.73,
        underbustCircumference: 925.39,
        backNeckToWaist: 412,
        sideNeckToBustPoint: 272.28,
        waistCircumference: 839.06,
        hipCircumference: 982.95,
        neckBaseCircumference: 408.2,
        neckCircumference: 379.39,
        upperArmLength: 340.79,
        forearmLength: 269.84,
        elbowCircumference: 276.93,
        wristCircumference: 174.15,
        thighCircumference: 595.93,
        kneeCircumference: 386.14,
        calfCircumference: 377.8,
        handCircumference: 213.74,
        upperArmCircumference: 317.1,
        forearmCircumference: 286.88,
      },
    },
    head: {
      length: 197.09,
      cephalicIndex: 76.95,
      circumference: 567.58,
      height: 239.18,
      faceHeight: 127.19,
      faceWidth: 140.44,
      mandibularWidth: 104.48,
      minimumFrontalWidth: 111.37,
      mouthOpening: 55.3,
      mandibularLaterotrusion: 10.4,
      face: {
        eyePair: {
          left: { palpebralFissureLength: 28.79, palpebralFissureHeight: 11.61 },
          right: {
            palpebralFissureLength: 28.79,
            palpebralFissureHeight: 11.61,
          },
        },
        intercanthalWidth: 32.69,
        nose: { width: 36.09, height: 56.59, protrusion: 21 },
        mouth: {
          width: 50.89,
          upperVermilionHeight: 7.5,
          lowerVermilionHeight: 8.7,
        },
      },
      earPair: {
        left: { length: 64.66, breadth: 29.05, protrusion: 24.2 },
        right: { length: 64.66, breadth: 29.05, protrusion: 24.2 },
      },
    },
    extremities: {
      hands: {
        left: {
          handLength: 193.76,
          palmLength: 116.78,
          handBreadth: 90.41,
          thumbLength: 69.56,
        },
        right: {
          handLength: 193.76,
          palmLength: 116.78,
          handBreadth: 90.41,
          thumbLength: 69.56,
        },
      },
      feet: {
        left: { footLength: 269.65, footBreadth: 100.59, ankleHeight: 67.06 },
        right: { footLength: 269.65, footBreadth: 100.59, ankleHeight: 67.06 },
      },
    },
  },
};
