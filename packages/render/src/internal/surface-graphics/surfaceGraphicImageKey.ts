import type { IAutoMovieImage, IAutoMovieModel } from "@automovie/interface";

/**
 * The decoded-texture key of an image id as a node of `model` resolves it.
 */
export function surfaceGraphicImageKey(
  model: IAutoMovieModel,
  asset: string,
): string {
  return (model.images ?? []).some(
    (image: IAutoMovieImage): boolean => image.id === asset,
  )
    ? `model:${model.id}:${asset}`
    : `asset:${asset}`;
}
