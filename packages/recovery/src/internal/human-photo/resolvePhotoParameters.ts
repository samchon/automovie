import type {
  IAutoMovieAdmissionError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto as Photo } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { assemblePhotoParameters } from "./assemblePhotoParameters";
import { assumePhotoStature } from "./assumePhotoStature";

/** Resolve what Human admits of the input, and hand its findings on beside it. */
export function resolvePhotoParameters<Estimate>(
  input: Photo.IResolution | string,
  human: Photo.IHuman<Estimate>,
): IAutoMovieResult<
  Photo.IPreview<Estimate>,
  IAutoMovieAdmissionError<"human">,
  Photo.IPreview<Estimate> | null
> {
  type Preview = IAutoMovieResult<
    Photo.IPreview<Estimate>,
    IAutoMovieAdmissionError<"human">,
    Photo.IPreview<Estimate> | null
  >;
  function preview(
    checked: IAutoMovieResult<
      Photo.IAdmission,
      IAutoMovieAdmissionError<"human">,
      Photo.IAdmission | null
    >,
  ): Preview {
    function measure(author: Photo.IAdmission): Photo.IPreview<Estimate> {
      const { parameters } = author;
      return {
        parameters,
        author,
        measures: human.AutoMovieHumanBodyAnatomy.resolve(parameters),
      };
    }
    return checked.success
      ? { ...checked, value: measure(checked.value) }
      : {
          ...checked,
          value: checked.value === null ? null : measure(checked.value),
        };
  }
  if (typeof input === "string")
    return preview(human.AutoMovieHumanParameters.decode(input, "auto"));
  const { measurement, prior }: Photo.IResolution = input;
  function resolve(parameters: IAutoMovieHumanParameters): Preview {
    return prior === undefined
      ? preview(human.AutoMovieHumanParameters.admit(parameters))
      : human.AutoMovieHumanParameters.resolve(parameters, prior);
  }
  const parameters: IAutoMovieHumanParameters = assemblePhotoParameters(input);
  const told: Preview = resolve(parameters);
  if (told.value === null || measurement === undefined) return told;
  const assumed: ReturnType<typeof assumePhotoStature> = assumePhotoStature(
    parameters,
    measurement,
    told.value.measures.stature,
  );
  if (assumed === null) return told;
  const scaled: Preview = resolve(assumed.parameters);
  if (scaled.value === null) return told;
  // The author record and the survey evidence keep what the photos told alone.
  const value: Photo.IPreview<Estimate> = {
    ...told.value,
    parameters: scaled.value.parameters,
    measures: scaled.value.measures,
    assumed: { stature: told.value.measures.stature, fields: assumed.fields },
  };
  return scaled.success ? { ...scaled, value } : { ...scaled, value };
}
