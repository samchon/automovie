import { AutoMovieHumanBodyLaw } from "@automovie/human";
import { AutoMovieRecoveryHumanPhoto, type AutoMovieRecoveryPhoto } from "@automovie/recovery";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

export interface IPhotoSurfaceRequest {
  parameters: IAutoMovieHumanParameters;
  views: AutoMovieRecoveryPhoto.IPhotoMarks[];
  stature?: number;
}

export type PhotoSurfaceResult = AutoMovieRecoveryPhoto.IPhotoComparison[] | string;

const sections = AutoMovieHumanBodyLaw.prepareSections();

/** Only the comparison rows leave this worker. */
function compare({ parameters, views, stature }: IPhotoSurfaceRequest): PhotoSurfaceResult {
  const body = sections(parameters);
  if (!body.success) return body.errors.map((error) => error.fix).join(" ");
  const result = AutoMovieRecoveryHumanPhoto.compareSurface(views, body.value, stature);
  if (!result.success) return result.errors.map((error) => error.fix).join(" ");
  return result.value.length ? result.value : "No marked rows intersect the regenerated surface.";
}

self.onmessage = (event: MessageEvent<IPhotoSurfaceRequest>): void => {
  try {
    self.postMessage(compare(event.data));
  } catch (error) {
    self.postMessage(error instanceof Error ? error.message : "Could not regenerate the body.");
  }
};
