import type { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanAppearance } from "@automovie/interface";
import type { AutoMovieRecoveryHumanPhoto as Photo } from "@automovie/recovery/photo";

export interface IHead extends Photo.IBaseline {
  id: string;
  appearance?: IAutoMovieHumanAppearance;
}

export type IProposal = Photo.IResolution;
export type IPreview = Photo.IPreview<AutoMovieHumanParameters.IBodyEstimate>;

export async function resolvePhotoParameters(data: IProposal | string): Promise<IPreview | string> {
  const { AutoMovieRecoveryHumanPhoto } = await import("@automovie/recovery/photo");
  const human = await import("@automovie/human");
  const result = AutoMovieRecoveryHumanPhoto.resolve<AutoMovieHumanParameters.IBodyEstimate>(data, human);
  if (!result.success) return result.errors.map((e) => e.path + " · " + e.fix).join(" ");
  return result.value;
}
