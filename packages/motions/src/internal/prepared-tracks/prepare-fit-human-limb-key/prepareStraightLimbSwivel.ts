import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreSwivelArcs,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMoviePlantChain,
  IAutoMovieResolvedBone,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IHumanLimbTrackKeys } from "../IHumanLimbTrackKeys";

/** Continue the swivel of a limb whose displayed joint has no resolved pole. */
export function prepareStraightLimbSwivel(
  { body, limb }: Pick<IHumanLimbTrackKeys, "body" | "limb">,
): (
  fit: IAutoMovieSeededChainFit,
  goal: IAutoMovieHumanLimbGoal,
) => ((swivel: number) => IAutoMovieSwivelNear | undefined) | undefined {
  const chain: IAutoMoviePlantChain = body.chains[limb]!.chain;
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    chain.upper,
    chain.lower,
    chain.effector,
  ]);
  return (fit, goal) => {
    const seed: IAutoMovieSeededChainFit["seed"] = fit.seed;
    if (
      seed === null ||
      goal.contact !== undefined ||
      (fit.value?.overshoot ??
      0) > 0
    )
      return undefined;
    const placed: ReturnType<typeof bones> = bones(fit.pose);
    const root: IAutoMovieResolvedBone = placed[AutoMovieCoreBoneIndex[chain.upper]]!;
    const mid: IAutoMovieResolvedBone = placed[AutoMovieCoreBoneIndex[chain.lower]]!;
    const end: IAutoMovieResolvedBone = placed[AutoMovieCoreBoneIndex[chain.effector]]!;
    const upper: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      mid.worldPosition,
      root.worldPosition,
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      end.worldPosition,
      root.worldPosition,
    );
    const length: number = AutoMovieCoreVector3.length(axis);
    // The elbow or knee's circle has film-unresolvable radius at extension.
    // Require forward alignment so a folded chain still owns its fitted pole.
    const along: number = AutoMovieCoreVector3.dot(axis, upper);
    if (
      along <= 0 || along >= length * length ||
      AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(axis, upper)) >
        length * AutoMovieCoreFilmTolerance.REFINEMENT ||
      AutoMovieCoreVector3.distance(end.worldPosition, goal.point) >
        AutoMovieCoreFilmTolerance.REFINEMENT ||
      (goal.rotation !== undefined &&
        AutoMovieCoreQuaternion.angle(end.worldRotation, goal.rotation) >
          (Math.PI / 180) * AutoMovieCoreRomTolerance)
    ) return undefined;

    const arcs: IAutoMovieSwivelArcs.IArc[] = [];
    for (const arc of [seed.feasible, seed.admitted]) {
      if (arc === undefined) continue;
      const held: IAutoMovieSwivelArcs.IArc | null =
        AutoMovieCoreSwivelArcs.prepareHolding([arc])(seed.swivel);
      if (held !== null) arcs.push(held);
    }
    return (preferred: number): IAutoMovieSwivelNear | undefined => {
      let swivel: number = seed.swivel +
        AutoMovieCoreMath.shortestDegrees(preferred - seed.swivel);
      for (const { from, to } of arcs)
        swivel = Math.min(to, Math.max(from, swivel));
      return Math.abs(swivel - seed.swivel) <= AutoMovieCoreRomTolerance
        ? undefined
        : {
            ...seed,
            swivel,
            prescribed: true,
            tolerance: AutoMovieCoreRomTolerance,
          };
    };
  };
}
