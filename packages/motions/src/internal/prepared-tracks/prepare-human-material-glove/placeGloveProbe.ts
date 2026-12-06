import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanGloveProbe } from "../../glove-fit/IHumanGloveProbe";

/** A probe's solid frame from its bone's frame in one shared placement. */
export function placeGloveProbe(
  frames: readonly IAutoMovieRigidTransform[],
  probe: IHumanGloveProbe,
): IAutoMovieRigidTransform {
  return AutoMovieEngineRigidTransform.prepareCompose(frames[probe.slot]!)(
    probe.local,
  );
}
