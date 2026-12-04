import type { AutoMovieEngineMotionPlantedSpring } from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPoleVaultSwingProps } from "./IPoleVaultSwingProps";
import { preparePoleVaultSwingResponse } from "./preparePoleVaultSwingResponse";

/** Prepare the planted pole response or refuse the approach at its run speed. */
export function poleVaultSwing(props: IPoleVaultSwingProps): AutoMovieEngineMotionPlantedSpring.ISwing {
  const outcome: AutoMovieEngineMotionPlantedSpring.Outcome = preparePoleVaultSwingResponse(props);
  if (!outcome.success)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "run",
      value: props.run,
      reason: `at ${props.run.toFixed(2)} m/s ${outcome.reason}`,
      fix: "run faster into the vault, or grip lower",
    });
  return outcome.value;
}
