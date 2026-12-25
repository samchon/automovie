import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { PHOTO_PERSON_F1 } from "./PHOTO_PERSON_F1";
import { PHOTO_PERSON_F2 } from "./PHOTO_PERSON_F2";
import { PHOTO_PERSON_M1 } from "./PHOTO_PERSON_M1";
import { PHOTO_PERSON_M2 } from "./PHOTO_PERSON_M2";

/** The people whose head and appearance supply what a photo does not show, by id. */
export const PHOTO_PEOPLE: Readonly<Record<"f1" | "f2" | "m1" | "m2", IAutoMovieHumanParameters>> = {
  f1: PHOTO_PERSON_F1,
  f2: PHOTO_PERSON_F2,
  m1: PHOTO_PERSON_M1,
  m2: PHOTO_PERSON_M2,
};
