import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

/** A neutral baseline with symmetric eyes and ears for photo recovery tests. */
export function createPhotoHead(): IAutoMovieHumanHeadIdentity {
  const ear: IAutoMovieHumanHeadIdentity["earPair"]["left"] = { length: 60, breadth: 32, protrusion: 15 };
  const eye: IAutoMovieHumanHeadIdentity["face"]["eyePair"]["left"] = {
    palpebralFissureLength: 28, palpebralFissureHeight: 10,
  };
  return {
    length: 180, cephalicIndex: 80, circumference: 550, height: 230,
    faceHeight: 120, faceWidth: 140, mandibularWidth: 110, minimumFrontalWidth: 100,
    mouthOpening: 45, mandibularLaterotrusion: 9, earPair: { left: ear, right: ear },
    face: {
      intercanthalWidth: 31, eyePair: { left: eye, right: eye },
      mouth: { width: 44, upperVermilionHeight: 8, lowerVermilionHeight: 10 },
      nose: { width: 35, height: 50, protrusion: 20 },
    },
  };
}
