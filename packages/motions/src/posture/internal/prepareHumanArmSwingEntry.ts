import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanArmSwingAngles } from "./HumanArmSwingAngles";
import type { HumanArmSwingEntered } from "./HumanArmSwingEntered";
import type {
  IPreparedHumanArmSwingClearance as IPreparedSwingClearance,
} from "../../internal/arm-trajectory/swing/IPreparedHumanArmSwingClearance";
import {
  prepareHumanArmSwingClearance as prepareCleared,
} from "../../internal/arm-trajectory/swing/prepareHumanArmSwingClearance";

/* The body and its quiet clearance, with either a held or a borrowed entry. */
export function prepareHumanArmSwingEntry(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
): IPreparedSwingEntry {
  const cleared: IPreparedSwingClearance = prepareCleared(body, sides);
  return {
    bind(entered?: HumanArmSwingEntered): IPreparedSwing {
      const baseline = cleared.baseline(entered);
      return (posture, resolved, hinted) =>
        cleared.write(posture, resolved, undefined, hinted, baseline);
    },
    read(posture, entered): IAutoMovieMotionHumanPosture {
      return cleared.write(
        posture,
        undefined,
        undefined,
        undefined,
        undefined,
        entered,
      );
    },
  };
}

type IPreparedSwing = (
  posture: IAutoMovieMotionHumanPosture,
  resolved?: IAutoMoviePose,
  hinted?: HumanArmSwingAngles,
) => IAutoMovieMotionHumanPosture;

interface IPreparedSwingEntry {
  bind(entered?: HumanArmSwingEntered): IPreparedSwing;
  read(posture: IAutoMovieMotionHumanPosture, entered: HumanArmSwingEntered): IAutoMovieMotionHumanPosture;
}
