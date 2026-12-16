import type {
  AutoMovieHumanSex,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanMassPrior,
  IAutoMovieHumanParameters,
  IAutoMovieRecoveryHumanPhotoMeasurement,
} from "@automovie/interface";
import type { AutoMovieHumanParameters } from "@automovie/human";

export interface IHead {
  id: string;
  head: IAutoMovieHumanHeadIdentity;
  sex?: AutoMovieHumanSex;
  appearance?: IAutoMovieHumanAppearance;
}

export interface IProposal {
  measurement?: IAutoMovieRecoveryHumanPhotoMeasurement;
  appearance?: IAutoMovieHumanAppearance;
  baseline: IHead;
  prior?: IAutoMovieHumanMassPrior;
}

export interface IPreview {
  parameters: Readonly<IAutoMovieHumanParameters>;
  measures: IAutoMovieHumanBodyMeasures;
  estimate?: AutoMovieHumanParameters.IBodyEstimate;
}

/** Keep observation-only input distinct from optional survey predictions and from edited JSON. */
export async function resolvePhotoParameters(data: IProposal | string): Promise<IPreview | string> {
  const { AutoMovieHumanParameters, AutoMovieHumanBodyAnatomy, AutoMovieHumanMeasurements } =
    await import("@automovie/human");
  if (typeof data === "string") {
    const result = AutoMovieHumanParameters.decode(data);
    if (!result.success) return result.errors.map((e) => e.path + " · " + e.fix).join(" ");
    const { parameters } = result.value;
    return { parameters, measures: AutoMovieHumanBodyAnatomy.resolve(parameters) };
  }
  const { baseline, measurement, prior } = data;
  const anatomy = { ...measurement?.anatomy, sex: baseline.sex };
  const appearance = data.appearance ? { appearance: data.appearance } : {};
  let estimate: IPreview["estimate"];
  let input: IAutoMovieHumanParameters = { body: { anatomy }, head: baseline.head };
  if (prior) {
    const converted = AutoMovieHumanMeasurements.convert(anatomy, prior, baseline.head);
    if (!converted.success) return converted.errors.map((e) => e.path + " · " + e.fix).join(" ");
    if (!data.appearance) return converted.value;
    estimate = converted.value.estimate;
    input = converted.value.parameters;
  }
  const result = AutoMovieHumanParameters.admit({ ...input, ...appearance });
  if (!result.success) return result.errors.map((e) => e.path + " · " + e.fix).join(" ");
  const { parameters } = result.value;
  return { parameters, measures: AutoMovieHumanBodyAnatomy.resolve(parameters), estimate };
}
