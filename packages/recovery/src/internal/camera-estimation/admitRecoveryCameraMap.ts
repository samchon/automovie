import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryError,
} from "../contracts";

import { admitRecoveryCameraScene } from "./admitRecoveryCameraScene";
import { openRecoveryCameraMap } from "./openRecoveryCameraMap";

/** Admit the views of a camera map as those of a scene. */
export function admitRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
): IAutoMovieResult<IAutoMovieRecoveryCameraChartCreation.IResult[], IAutoMovieRecoveryError.IAdmission, IAutoMovieRecoveryCameraChartCreation.IResult[] | null> {
  return admitRecoveryCameraScene(openRecoveryCameraMap(input));
}
