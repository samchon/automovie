import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitRecoveryCameraScene } from "./admitRecoveryCameraScene";
import { openRecoveryCameraMap } from "./openRecoveryCameraMap";

/** Admit the views of a camera map as those of a scene. */
export function admitRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult[], IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraChartCreation.IResult[] | null> {
  return admitRecoveryCameraScene(openRecoveryCameraMap(input));
}
