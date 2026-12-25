import {
  AutoMovieHumanHairColor,
  AutoMovieHumanHairCurl,
  AutoMovieHumanHairStyle,
  AutoMovieHumanHairline,
  AutoMovieHumanLowerUnderwear,
  AutoMovieHumanSex,
  AutoMovieHumanUpperUnderwear,
} from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

/**
 * A tall woman in the Human parameter units; an omitted measure takes its
 * survey default.
 *
 * She stands one standard deviation over the mean stature of ANSUR 1988's
 * women, and every other measure is the one the survey's correlations expect
 * at that stature: the conditional mean under a normal distribution of all
 * measures together. The face takes published means. Lengths are rounded to a
 * hundredth of a millimetre.
 */
export const PHOTO_PERSON_F1: IAutoMovieHumanParameters = {
  body: {
    anatomy: {
      sex: AutoMovieHumanSex.Female,
      bodyFatPercentage: 28.44,
      inseam: 745.71,
      stature: 1692.97,
      biacromialBreadth: 371.41,
      chestCircumference: 921.2,
      bustPointWidth: 188.14,
      underbustCircumference: 783.25,
      backNeckToWaist: 379.26,
      sideNeckToBustPoint: 274.26,
      waistCircumference: 737.39,
      hipCircumference: 988.6,
      neckBaseCircumference: 352.52,
      neckCircumference: 320.52,
      upperArmLength: 324.82,
      forearmLength: 253.74,
      elbowCircumference: 243.65,
      wristCircumference: 154.75,
      thighCircumference: 592.01,
      kneeCircumference: 374.43,
      calfCircumference: 359.05,
      handCircumference: 190.07,
      upperArmCircumference: 272.3,
      forearmCircumference: 242.71,
    },
  },
  head: {
    length: 189.49,
    cephalicIndex: 76.55,
    circumference: 551.33,
    height: 227.19,
    faceHeight: 120.61,
    faceWidth: 132.35,
    mandibularWidth: 97.77,
    minimumFrontalWidth: 106.34,
    mouthOpening: 50.5,
    mandibularLaterotrusion: 10.3,
    face: {
      eyePair: {
        left: { palpebralFissureLength: 28.02, palpebralFissureHeight: 11.72 },
        right: { palpebralFissureLength: 28.02, palpebralFissureHeight: 11.72 },
      },
      intercanthalWidth: 31.55,
      nose: { width: 32.86, height: 55.63, protrusion: 20.54 },
      mouth: { width: 48.48, upperVermilionHeight: 7.53, lowerVermilionHeight: 8.64 },
    },
    earPair: {
      left: { length: 60.69, breadth: 27.79, protrusion: 21.96 },
      right: { length: 60.69, breadth: 27.79, protrusion: 21.96 },
    },
  },
  extremities: {
    hands: {
      left: { handLength: 186.61, palmLength: 112.01, handBreadth: 81.15, thumbLength: 65.5 },
      right: { handLength: 186.61, palmLength: 112.01, handBreadth: 81.15, thumbLength: 65.5 },
    },
    feet: {
      left: { footLength: 252.6, footBreadth: 91.66, ankleHeight: 62.73 },
      right: { footLength: 252.6, footBreadth: 91.66, ankleHeight: 62.73 },
    },
  },
  appearance: {
    skin: {
      oiliness: 0.3,
      wrinkles: 0,
      seed: 1,
    },
    hair: {
      style: AutoMovieHumanHairStyle.Bob,
      color: AutoMovieHumanHairColor.Black,
      length: 250,
      curl: AutoMovieHumanHairCurl.II,
      hairline: AutoMovieHumanHairline.BellShaped,
    },
    browPair: {
      left: { color: AutoMovieHumanHairColor.Black },
      right: { color: AutoMovieHumanHairColor.Black },
    },
    lashPair: {
      left: { color: AutoMovieHumanHairColor.Black, length: 9 },
      right: { color: AutoMovieHumanHairColor.Black, length: 9 },
    },
    underwear: {
      bottom: AutoMovieHumanLowerUnderwear.Briefs,
      top: AutoMovieHumanUpperUnderwear.Bra,
      color: "#4A5568",
    },
  },
} satisfies IAutoMovieHumanParameters;
