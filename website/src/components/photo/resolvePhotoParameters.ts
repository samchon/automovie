import type { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieHumanAppearance } from "@automovie/interface";
import type { AutoMovieRecoveryHumanPhoto } from "@automovie/recovery/photo";

import { describeFindings, previewFindings } from "../../stage/previewFindings";

export interface IHead extends AutoMovieRecoveryHumanPhoto.IBaseline {
  id: string;
  appearance?: IAutoMovieHumanAppearance;
}

export type IProposal = AutoMovieRecoveryHumanPhoto.IResolution;
export interface IPreview extends AutoMovieRecoveryHumanPhoto.IPreview<AutoMovieHumanParameters.IBodyEstimate> {
  /** Findings on the usable parameters. */
  problem?: string;
}

/** The usable parameters, or what is wrong where nothing is usable. */
export async function resolvePhotoParameters(data: IProposal | string, evidence?: string): Promise<IPreview | string> {
  const { AutoMovieRecoveryHumanPhoto } = await import("@automovie/recovery/photo");
  const human = await import("@automovie/human");
  const result = evidence !== undefined && typeof data === "string"
    ? human.AutoMovieHumanParameters.replay(data, evidence)
    : AutoMovieRecoveryHumanPhoto.resolve<AutoMovieHumanParameters.IBodyEstimate>(data, human);
  const { text } = describeFindings(previewFindings(result));
  if (result.value === null) return text || "The parameters could not be resolved.";
  return text ? { ...result.value, problem: text } : result.value;
}
