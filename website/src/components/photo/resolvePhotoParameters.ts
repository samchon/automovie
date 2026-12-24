import type { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanAppearance } from "@automovie/interface";
import type { AutoMovieRecoveryHumanPhoto as Photo } from "@automovie/recovery/photo";

export interface IHead extends Photo.IBaseline {
  id: string;
  appearance?: IAutoMovieHumanAppearance;
}

export type IProposal = Photo.IResolution;
export interface IPreview extends Photo.IPreview<AutoMovieHumanParameters.IBodyEstimate> {
  /** What the parameters were changed in to be usable. */
  problem?: string;
}

/** The usable parameters, or what is wrong where nothing is usable. */
export async function resolvePhotoParameters(data: IProposal | string, evidence?: string): Promise<IPreview | string> {
  const { AutoMovieRecoveryHumanPhoto } = await import("@automovie/recovery/photo");
  const human = await import("@automovie/human");
  const result = evidence !== undefined && typeof data === "string"
    ? human.AutoMovieHumanParameters.replay(data, evidence)
    : AutoMovieRecoveryHumanPhoto.resolve<AutoMovieHumanParameters.IBodyEstimate>(data, human);
  if (result.success) return result.value;
  const problem: string = result.errors.map((e) => e.path + " · " + e.fix).join(" ");
  return result.value === null ? problem : { ...result.value, problem };
}
