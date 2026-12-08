import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingAdvance,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareStrikingAdvanceStance,
} from "../striking-travel/prepareStrikingAdvanceStance";
import {
  readStrikingAdvanceTravel,
} from "../striking-travel/readStrikingAdvanceTravel";
import {
  prepareResolveHumanTrunk,
} from "../trunk-pose/prepareResolveHumanTrunk";
import type {
  ShoulderContext,
} from "./prepare-striking-blade-shoulder/ShoulderContext";

/**
 * Read the strike-time shoulder in world metres, using the full authored
 * advance when no travel is given.
 */
export function prepareStrikingBladeShoulder(
  context: Pick<IAutoMovieMotionHumanActionContext, ShoulderContext>,
  side: AutoMovieHumanSide,
  advance: IAutoMovieMotionHumanStrikingAdvance.Advance,
  line: IAutoMovieVector3,
  travel: number = readStrikingAdvanceTravel(context, advance),
): IAutoMovieVector3 {
  return prepareResolveHumanTrunk(context.body)(
    advance === "none"
      ? context.entry.posture
      : prepareStrikingAdvanceStance(context, side, line)(travel, null),
  )[
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm
  ]!.worldPosition;
}
