import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { FISHEYE_PHOTO_LENS_MODEL } from "./FISHEYE_PHOTO_LENS_MODEL";
import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";
import { createBrownPhotoLensModel } from "./createBrownPhotoLensModel";

const MODELS: Readonly<Record<IRecoveryPhotoLensModel.Id, IRecoveryPhotoLensModel>> = {
  pinhole: {
    coefficients: [],
    straight: true,
    distort: (
      x: number,
      y: number,
      _: readonly number[],
      out: AutoMovieVector2Tuple,
    ): void => {
      out[0] = x;
      out[1] = y;
    },
    differentiate: (): IRecoveryPhotoLensModel.IDerivative => ({
      ray: [1, 0, 0, 1],
      coefficients: [[], []],
    }),
    slope: (radius: number): number => (radius >= 0 ? 1 : 0),
  },
  brown: createBrownPhotoLensModel(2),
  "brown-conrady": createBrownPhotoLensModel(3),
  fisheye: FISHEYE_PHOTO_LENS_MODEL,
};

/** Finds the functions of a named lens model. A supplied model is its own. */
export function resolveRecoveryPhotoLensModel(
  model: IRecoveryPhotoLensModel.Id | IRecoveryPhotoLensModel,
): IRecoveryPhotoLensModel {
  return typeof model === "string" ? MODELS[model] : model;
}
