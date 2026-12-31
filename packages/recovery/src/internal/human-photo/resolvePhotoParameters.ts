import type {
  IAutoMovieAdmissionError,
  IAutoMovieHumanParameters,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieRecoveryHumanPhoto } from "../../photo/AutoMovieRecoveryHumanPhoto";
import { assemblePhotoParameters } from "./assemblePhotoParameters";
import { assumePhotoStature } from "./assumePhotoStature";

/** Resolve what Human admits of the input, and hand its findings on beside it. */
export function resolvePhotoParameters<Estimate>(
  input: AutoMovieRecoveryHumanPhoto.IResolution | string,
  human: AutoMovieRecoveryHumanPhoto.IHuman<Estimate>,
): IAutoMovieResult<
  AutoMovieRecoveryHumanPhoto.IPreview<Estimate>,
  IAutoMovieAdmissionError<"human">,
  AutoMovieRecoveryHumanPhoto.IPreview<Estimate> | null
> {
  type Preview = IAutoMovieResult<
    AutoMovieRecoveryHumanPhoto.IPreview<Estimate>,
    IAutoMovieAdmissionError<"human">,
    AutoMovieRecoveryHumanPhoto.IPreview<Estimate> | null
  >;
  function preview(
    checked: IAutoMovieResult<
      AutoMovieRecoveryHumanPhoto.IAdmission,
      IAutoMovieAdmissionError<"human">,
      AutoMovieRecoveryHumanPhoto.IAdmission | null
    >,
  ): Preview {
    function measure(author: AutoMovieRecoveryHumanPhoto.IAdmission): AutoMovieRecoveryHumanPhoto.IPreview<Estimate> {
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
  const { measurement, prior }: AutoMovieRecoveryHumanPhoto.IResolution = input;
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
  const toldErrors: readonly IAutoMovieAdmissionError<"human">[] = told.success
    ? []
    : told.errors;
  const scaledErrors: readonly IAutoMovieAdmissionError<"human">[] =
    scaled.success ? [] : scaled.errors;
  const errors: IAutoMovieAdmissionError<"human">[] = mergeFindings(
    toldErrors,
    scaledErrors,
  );
  // The shown parameters stand at the assumed height. What Human then warns of at
  // a site replaces what it warned there without any height.
  const scaledWarnings: readonly IAutoMovieAdmissionError<"human">[] =
    scaled.warnings ?? [];
  const warnings: IAutoMovieAdmissionError<"human">[] = mergeFindings(
    (told.warnings ?? []).filter(
      (entry: IAutoMovieAdmissionError<"human">): boolean =>
        scaled.value === null ||
        !scaledWarnings.some((other: IAutoMovieAdmissionError<"human">): boolean =>
          sameSite(entry, other),
        ),
    ),
    scaledWarnings,
  );
  const beside = warnings.length > 0 ? { warnings } : {};
  if (scaled.value === null)
    return {
      success: false,
      value: told.value,
      errors,
      ...beside,
    };
  // The author record and the survey evidence keep what the photos told alone.
  const value: AutoMovieRecoveryHumanPhoto.IPreview<Estimate> = {
    ...told.value,
    parameters: scaled.value.parameters,
    measures: scaled.value.measures,
    assumed: { stature: told.value.measures.stature, fields: assumed.fields },
  };
  return errors.length > 0
    ? { success: false, value, errors, ...beside }
    : { success: true, value, ...beside };
}

function isBodyFinding(finding: IAutoMovieAdmissionError<"human">): boolean {
  return (
    finding.path === "$.body" || finding.path.startsWith("$.body.")
  );
}

function isPriorFinding(finding: IAutoMovieAdmissionError<"human">): boolean {
  return (
    finding.path === "$.prior" || finding.path.startsWith("$.prior.")
  );
}

function sameSite(
  a: IAutoMovieAdmissionError<"human">,
  b: IAutoMovieAdmissionError<"human">,
): boolean {
  return a.domain === b.domain && a.kind === b.kind && a.path === b.path;
}

function sameFinding(
  a: IAutoMovieAdmissionError<"human">,
  b: IAutoMovieAdmissionError<"human">,
): boolean {
  return (
    sameSite(a, b) &&
    a.severity === b.severity &&
    a.expected === b.expected &&
    a.reason === b.reason &&
    a.fix === b.fix &&
    Object.is(a.value, b.value)
  );
}

/**
 * Merge findings from the unscaled (`told`) and assumed-height (`scaled`)
 * passes without duplicating shared findings while preserving Human's
 * declaration order (`body`, `prior`, remaining groups).
 */
function mergeFindings(
  told: readonly IAutoMovieAdmissionError<"human">[],
  scaled: readonly IAutoMovieAdmissionError<"human">[],
): IAutoMovieAdmissionError<"human">[] {
  const merged: IAutoMovieAdmissionError<"human">[] = [...scaled];
  const toldOnly: IAutoMovieAdmissionError<"human">[] = told.filter(
    (entry: IAutoMovieAdmissionError<"human">): boolean =>
      !merged.some((other: IAutoMovieAdmissionError<"human">): boolean =>
        sameFinding(entry, other),
      ),
  );
  if (toldOnly.length === 0) return merged;
  const toldBody: IAutoMovieAdmissionError<"human">[] = [];
  const toldPrior: IAutoMovieAdmissionError<"human">[] = [];
  const toldOther: IAutoMovieAdmissionError<"human">[] = [];
  for (const entry of toldOnly) {
    if (isBodyFinding(entry)) toldBody.push(entry);
    else if (isPriorFinding(entry)) toldPrior.push(entry);
    else toldOther.push(entry);
  }
  if (toldBody.length > 0) {
    const afterBody: number = merged.findIndex(
      (entry: IAutoMovieAdmissionError<"human">): boolean =>
        !isBodyFinding(entry),
    );
    merged.splice(afterBody < 0 ? merged.length : afterBody, 0, ...toldBody);
  }
  if (toldPrior.length > 0) {
    const beforePrior: number = merged.findIndex(
      (entry: IAutoMovieAdmissionError<"human">): boolean =>
        !isBodyFinding(entry),
    );
    merged.splice(
      beforePrior < 0 ? merged.length : beforePrior,
      0,
      ...toldPrior,
    );
  }
  if (toldOther.length > 0) merged.push(...toldOther);
  return merged;
}
