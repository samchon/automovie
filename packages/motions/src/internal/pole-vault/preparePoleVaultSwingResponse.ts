import { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";

import type { IPoleVaultSwingProps } from "./IPoleVaultSwingProps";

/** Prepare the planted pole and vaulter response with the common stiffness of 250 N/m. */
export function preparePoleVaultSwingResponse(props: IPoleVaultSwingProps): AutoMovieEngineMotionPlantedSpring.Outcome {
  return AutoMovieEngineMotionPlantedSpring.prepare({
    ...props,
    stiffness: 250,
  });
}
