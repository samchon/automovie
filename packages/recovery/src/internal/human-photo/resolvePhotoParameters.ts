import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { assemblePhotoParameters } from "./assemblePhotoParameters";

export function resolvePhotoParameters<Estimate>(
  input: Photo.IResolution | string,
  human: Photo.IHuman<Estimate>,
): IAutoMovieResult<Photo.IPreview<Estimate>, IAutoMovieHumanError, null> {
  let checked: IAutoMovieResult<Photo.IAdmission, IAutoMovieHumanError, null>;
  if (typeof input === "string")
    checked = human.AutoMovieHumanParameters.decode(input, "auto");
  else {
    const parameters: IAutoMovieHumanParameters = assemblePhotoParameters(
      input,
    );
    if (input.prior !== undefined)
      return human.AutoMovieHumanParameters.resolve(parameters, input.prior);
    checked = human.AutoMovieHumanParameters.admit(parameters);
  }
  if (!checked.success) return checked;
  const { parameters } = checked.value;
  return {
    ...checked,
    value: {
      parameters,
      author: checked.value,
      measures: human.AutoMovieHumanBodyAnatomy.resolve(parameters),
    },
  };
}
