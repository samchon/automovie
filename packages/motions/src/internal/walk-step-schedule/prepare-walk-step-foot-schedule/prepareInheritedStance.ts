import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import type { IWalkStepFootInherited } from "../IWalkStepFootInherited";

/**
 * Ease a previously scheduled landing into its new gait about the same sole
 * datum.
 */
export function prepareInheritedStance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  foot: IWalkStepFootInherited,
  strike: number,
  leaving: number,
  typical: number,
  staged: (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
): (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot {
  const settle: number = Math.min(typical, leaving - strike) / 3;
  const placed: IAutoMovieMotionHumanWalkFoot.IFoot = staged(strike + settle);
  const output: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    foot.socket,
  )();
  const input: IAutoMovieVector3 = foot.contact ?? output;
  const contact: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(input, output);
  const anchor: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      foot.anchor,
      AutoMovieEngineVector3.add(
        placed.placement.ankle,
        AutoMovieEngineQuaternion.rotateVector(
          placed.placement.rotation,
          output,
        ),
      ),
    );
  const turn: (
    ratio: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement["rotation"] =
    AutoMovieEngineQuaternion.prepareSlerp(
      foot.placement.rotation,
      placed.placement.rotation,
    );
  const toes: number = placed.toes - foot.toes;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
    if (t <= strike) return { placement: foot.placement, toes: foot.toes };
    if (t >= strike + settle) return staged(t);
    const ratio: number = share((t - strike) / settle);
    const rotation: IAutoMovieMotionHumanFoot.IPlacement["rotation"] =
      turn(ratio);
    return {
      placement: {
        rotation,
        ankle: AutoMovieEngineVector3.subtract(
          anchor(ratio),
          AutoMovieEngineQuaternion.rotateVector(rotation, contact(ratio)),
        ),
      },
      toes: foot.toes + toes * ratio,
    };
  };
}
