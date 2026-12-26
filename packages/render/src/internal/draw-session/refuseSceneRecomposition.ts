import type { IAutoMovieCaptureAdmissionError } from "@automovie/interface";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { refuseRecomposition } from "../inspection-identity/refuseRecomposition";

/** Apply `refuseRecomposition` to a created scene, whose own views it reads. */
export function refuseSceneRecomposition(
  name: string,
  scene: Pick<IAutoMovieRenderDrawScene, "views" | "asComposed">,
  request: Parameters<typeof refuseRecomposition>[1],
): IAutoMovieCaptureAdmissionError[] {
  return refuseRecomposition(
    {
      name,
      views: Object.keys(scene.views ?? {}),
      asComposed: scene.asComposed === true,
    },
    request,
  );
}
