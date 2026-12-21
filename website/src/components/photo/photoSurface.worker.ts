import { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieRecoveryHumanPhoto, type AutoMovieRecoveryPhoto } from "@automovie/recovery";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

export interface IPhotoSurfaceRequest {
  parameters: IAutoMovieHumanParameters;
  views: AutoMovieRecoveryPhoto.IPhotoMarks[];
  stature?: number;
}

export type PhotoSurfaceResult = AutoMovieRecoveryPhoto.IPhotoComparison[] | string;

const compiler = new AutoMovieCompilerModel();
const LOCATION = {
  file: "website/src/components/photo/photoSurface.worker.ts",
  line: 1,
  column: 1,
} as const;

/** Only the comparison rows leave this worker. */
function compare({ parameters, views, stature }: IPhotoSurfaceRequest): PhotoSurfaceResult {
  const { pose: _pose, ...clean } = parameters;
  const body = compiler.product(
    { type: "human", id: "photo-subject", location: LOCATION, parameters: clean },
    { type: "bodySections" },
  );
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
