import type { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";

import type { IPoleVaultSwingProps } from "./IPoleVaultSwingProps";
import { preparePoleVaultSwingResponse } from "./preparePoleVaultSwingResponse";

/** Judge a candidate grip with the same planted-pole response as the displayed vault. */
export function judgePoleVaultSwingGrip(props: IPoleVaultSwingProps): IGripTrial {
  const outcome: AutoMovieEngineMotionPlantedSpring.Outcome = preparePoleVaultSwingResponse(props);
  return { failure: outcome.success ? null : outcome.reason };
}

/** The grip search needs only a pass or refusal. */
interface IGripTrial {
  failure: string | null;
}
