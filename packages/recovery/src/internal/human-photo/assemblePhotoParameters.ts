import type { IAutoMovieHumanParameters } from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto } from "../../photo/AutoMovieRecoveryHumanPhoto";

export function assemblePhotoParameters(
  input: AutoMovieRecoveryHumanPhoto.IProposal,
): IAutoMovieHumanParameters {
  const { baseline, measurement, appearance } = input;
  const anatomy = { ...measurement?.anatomy };
  if (baseline.sex !== undefined) anatomy.sex = baseline.sex;
  return {
    body: { anatomy },
    head: structuredClone(baseline.head),
    ...(baseline.extremities === undefined
      ? {}
      : { extremities: structuredClone(baseline.extremities) }),
    ...(appearance === undefined ? {} : { appearance: structuredClone(appearance) }),
  };
}
