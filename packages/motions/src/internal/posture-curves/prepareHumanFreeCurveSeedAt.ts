import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveSeedKnot } from "./IHumanFreeCurveSeedKnot";
import type { IHumanFreeCurveSeedLeg } from "./IHumanFreeCurveSeedLeg";
import type { IPrepareHumanFreeCurvePrepared as IPrepared } from "./IPrepareHumanFreeCurvePrepared";

/**
 * The prior a phase inside the knots is corrected from: the knot nearer the
 * origin of the phase's knot interval, its legs' swivels moved to the trajectory's
 * at the phase, in that knot's own turn.
 */
export function prepareHumanFreeCurveSeedAt({
  pivot,
  ratios,
  anchors,
  limbs,
  turns,
  trajectory,
}: IPrepared): (ratio: number) => IHumanFreeCurveFitAnchor {
  const find: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(
    ratios.length,
    (index: number): number => ratios[index]!,
    "next",
  );
  const knots: readonly IHumanFreeCurveSeedKnot[] = anchors.map(
    (anchor: IHumanFreeCurveFitAnchor, k: number): IHumanFreeCurveSeedKnot => ({
      anchor,
      legs: limbs.map(
        (limb: AutoMovieHumanLimb, c: number): IHumanFreeCurveSeedLeg => ({
          limb,
          seed: anchor.seeds[limb]!,
          turn: turns[k]![c]!,
        }),
      ),
    }),
  );
  return (ratio: number): IHumanFreeCurveFitAnchor => {
    const low: number = find(ratio);
    const { anchor, legs } = knots[ratio > pivot ? low : low + 1]!;
    const swivels: number[] = trajectory.position(ratio);
    const seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] = {
      ...anchor.seeds,
    };
    legs.forEach(
      ({ limb, seed, turn }: IHumanFreeCurveSeedLeg, c: number): void => {
        seeds[limb] = { ...seed, swivel: swivels[c]! - turn };
      },
    );
    return { seeds, rotations: anchor.rotations };
  };
}
