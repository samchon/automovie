import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { assemblePhotoParameters } from "./assemblePhotoParameters";

/** Resolve what Human admits of the input, and hand its findings on beside it. */
export function resolvePhotoParameters<Estimate>(
  input: Photo.IResolution | string,
  human: Photo.IHuman<Estimate>,
): IAutoMovieResult<Photo.IPreview<Estimate>, IAutoMovieHumanError, Photo.IPreview<Estimate> | null> {
  function preview(author: Photo.IAdmission): Photo.IPreview<Estimate> {
    const { parameters } = author;
    return {
      parameters,
      author,
      measures: human.AutoMovieHumanBodyAnatomy.resolve(parameters),
    };
  }
  let checked: IAutoMovieResult<Photo.IAdmission, IAutoMovieHumanError, Photo.IAdmission | null>;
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
  return checked.success
    ? { ...checked, value: preview(checked.value) }
    : {
        ...checked,
        value: checked.value === null ? null : preview(checked.value),
      };
}
