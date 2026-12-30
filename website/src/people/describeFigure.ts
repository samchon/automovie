import { AutoMovieHumanParameters } from "@automovie/human";

import { PHOTO_PERSON_F2 } from "../components/photo/PHOTO_PERSON_F2";
import { PHOTO_PERSON_M2 } from "../components/photo/PHOTO_PERSON_M2";
import type { IFigure } from "./IPerson";
import { requireAdult } from "./requireAdult";

/** Estimate the build from both observations. Keep the finish independent of the measurements. */
export function describeFigure({ sex, age, height, weight }: IFigure): AutoMovieHumanParameters.IPerson {
  requireAdult(age, "The person");
  const { massKg, parameters } = AutoMovieHumanParameters.fromRecord({
    sex, measures: { stature: 10 * height, mass: weight },
  });
  return {
    massKg,
    parameters: {
      ...parameters,
      body: { ...parameters.body, ageYears: age },
      appearance: (sex === "female" ? PHOTO_PERSON_F2 : PHOTO_PERSON_M2).appearance,
      pigmentation: { melanin: 0.12, eumelaninShare: 0.7, haemoglobin: 0.012, iris: "brown" },
    },
  };
}
