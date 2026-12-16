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
  let estimate: Estimate | undefined;
  let warnings: readonly IAutoMovieHumanError[] | undefined;
  if (typeof input === "string")
    checked = human.AutoMovieHumanParameters.decode(input);
  else {
    let parameters: IAutoMovieHumanParameters = assemblePhotoParameters(input);
    if (input.prior !== undefined) {
      const converted: IAutoMovieResult<Photo.IPreview<Estimate>, IAutoMovieHumanError, null> =
        human.AutoMovieHumanMeasurements.convert(parameters.body.anatomy, input.prior, parameters.head);
      if (!converted.success || input.appearance === undefined) return converted;
      warnings = converted.warnings;
      estimate = converted.value.estimate;
      parameters = { ...converted.value.parameters, appearance: input.appearance };
    }
    checked = human.AutoMovieHumanParameters.admit(parameters);
  }
  if (warnings !== undefined)
    checked = { ...checked, warnings: [...warnings, ...(checked.warnings ?? [])] };
  if (!checked.success) return checked;
  const { parameters } = checked.value;
  return {
    ...checked,
    value: {
      parameters,
      measures: human.AutoMovieHumanBodyAnatomy.resolve(parameters),
      ...(estimate === undefined ? {} : { estimate }),
    },
  };
}
