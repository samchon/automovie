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
  let author: Photo.IAdmission | undefined;
  let estimate: Estimate | undefined;
  let warnings: readonly IAutoMovieHumanError[] | undefined;
  if (typeof input === "string")
    checked = human.AutoMovieHumanParameters.decode(input, "auto");
  else {
    let parameters: IAutoMovieHumanParameters = assemblePhotoParameters(input);
    if (input.prior !== undefined) {
      if (human.AutoMovieHumanParameters.resolve)
        return human.AutoMovieHumanParameters.resolve(parameters, input.prior);
      // A host exposing only the compact converter may discard appearance.
      // Preserve the observations separately before any predictions enter it.
      const neutral = human.AutoMovieHumanParameters.admit(parameters);
      if (!neutral.success) return neutral;
      author = neutral.value;
      const converted: IAutoMovieResult<Photo.IPreview<Estimate>, IAutoMovieHumanError, null> =
        human.AutoMovieHumanMeasurements.convert(parameters.body.anatomy, input.prior, parameters.head);
      if (!converted.success) return converted;
      if (input.appearance === undefined)
        return { ...converted, value: { ...converted.value, author } };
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
      author: author ?? checked.value,
      measures: human.AutoMovieHumanBodyAnatomy.resolve(parameters),
      ...(estimate === undefined ? {} : { estimate }),
    },
  };
}
