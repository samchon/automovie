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

/** One comparison session for the current subject's edits. */
export class PhotoSurface {
  private readonly compiler = new AutoMovieCompilerModel();

  public close(): void {
    this.compiler.close();
  }

  public async compare(
    { parameters, views, stature }: IPhotoSurfaceRequest,
    signal: AbortSignal,
  ): Promise<PhotoSurfaceResult> {
    await allowEdit(signal);
    const body = this.compiler.product(
      { type: "human", id: "photo-subject", parameters },
      { type: "bodySections" },
    );
    await allowEdit(signal);
    if (body.value === null)
      return describeFindings(previewFindings(body)).text || "Could not regenerate the body.";
    const result = AutoMovieRecoveryHumanPhoto.compareSurface(views, body.value, stature);
    const { text } = describeFindings(previewFindings(body, result));
    await allowEdit(signal);
    if (!result.value?.length) return text || "No marked rows intersect the regenerated surface.";
    return { rows: result.value, problem: text || undefined };
  }
}

async function allowEdit(signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  await new Promise<void>((resolve) => { setTimeout(resolve, 0); });
  signal.throwIfAborted();
}
