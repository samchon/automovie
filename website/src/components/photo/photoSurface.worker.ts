import { AutoMovieCompilerModel } from "@automovie/compiler";
import { AutoMovieRecoveryHumanPhoto, type AutoMovieRecoveryPhoto } from "@automovie/recovery";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

export interface IPhotoSurfaceRequest {
  parameters: IAutoMovieHumanParameters;
  views: AutoMovieRecoveryPhoto.IPhotoMarks[];
  stature?: number;
}

export interface IPhotoSurfaceComparison {
  rows: AutoMovieRecoveryPhoto.IPhotoComparison[];
  /** Marks that were left out of the comparison. */
  problem?: string;
}

export type PhotoSurfaceResult = IPhotoSurfaceComparison | string;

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
  const fixes: string[] = body.success ? [] : body.errors.map((error) => error.fix);
  if (body.value === null) return fixes.join(" ");
  const result = AutoMovieRecoveryHumanPhoto.compareSurface(views, body.value, stature);
  if (!result.success) fixes.push(...result.errors.map((error) => error.fix));
  const problem: string | undefined = fixes.length ? fixes.join(" ") : undefined;
  if (!result.value?.length) return problem ?? "No marked rows intersect the regenerated surface.";
  return { rows: result.value, problem };
}

self.onmessage = (event: MessageEvent<IPhotoSurfaceRequest>): void => {
  try {
    self.postMessage(compare(event.data));
  } catch (error) {
    self.postMessage(error instanceof Error ? error.message : "Could not regenerate the body.");
  }
};
