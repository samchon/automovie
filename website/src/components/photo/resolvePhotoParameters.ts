import type {
  AutoMovieHumanSex,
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
}

export interface IProposal {
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement;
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
  const anatomy = { ...measurement.anatomy, sex: baseline.sex };
  if (prior) {
    const converted = AutoMovieHumanMeasurements.convert(anatomy, prior, baseline.head);
    if (!converted.success) return converted.errors.map((e) => e.path + " · " + e.fix).join(" ");
    return converted.value;
  }
  const result = AutoMovieHumanParameters.admit({ body: { anatomy }, head: baseline.head });
  if (!result.success) return result.errors.map((e) => e.path + " · " + e.fix).join(" ");
  const { parameters } = result.value;
  return { parameters, measures: AutoMovieHumanBodyAnatomy.resolve(parameters) };
}
