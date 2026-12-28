import { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieRecoveryHumanPhoto, type AutoMovieRecoveryPhoto } from "@automovie/recovery";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { describeFindings, previewFindings } from "../../stage/previewFindings";

export interface IPhotoSurfaceRequest {
  parameters: IAutoMovieHumanParameters;
  views: AutoMovieRecoveryPhoto.IPhotoMarks[];
  stature?: number;
}

export interface IPhotoSurfaceComparison {
  rows: AutoMovieRecoveryPhoto.IPhotoComparison[];
  /** Findings from building the body and comparing the marks. */
  problem?: string;
}

export type PhotoSurfaceResult = IPhotoSurfaceComparison | string;

const compiler = new AutoMovieCompilerModel();

/** Only the comparison rows and their findings leave this worker. */
function compare({ parameters, views, stature }: IPhotoSurfaceRequest): PhotoSurfaceResult {
  const body = compiler.product(
    { type: "human", id: "photo-subject", parameters },
    { type: "bodySections" },
  );
  if (body.value === null)
    return describeFindings(previewFindings(body)).text || "Could not regenerate the body.";
  const result = AutoMovieRecoveryHumanPhoto.compareSurface(views, body.value, stature);
  const { text } = describeFindings(previewFindings(body, result));
  if (!result.value?.length) return text || "No marked rows intersect the regenerated surface.";
  return { rows: result.value, problem: text || undefined };
}

self.onmessage = (event: MessageEvent<IPhotoSurfaceRequest>): void => {
  try {
    self.postMessage(compare(event.data));
  } catch (error) {
    self.postMessage(error instanceof Error ? error.message : "Could not regenerate the body.");
  }
};
