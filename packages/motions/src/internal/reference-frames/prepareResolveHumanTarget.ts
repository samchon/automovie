import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { isHumanTargetTrunk } from "../trunk-pose/isHumanTargetTrunk";
import { prepareHumanTargetFallback } from "./prepareHumanTargetFallback";
import { prepareHumanTrunkRegion } from "../trunk-pose/prepareHumanTrunkRegion";

/**
 * A target resolved to a place.
 *
 * @param context The action's body and aim.
 * @param target The target; absent for an action without one.
 * @param place The action's default place.
 * @returns The place at film seconds, on the performer's posture then: a
 *   default place is ahead of it and a self region is read on it.
 * @throws When a self region is on a limb, which a posture does not place
 *   before its limbs are solved.
 */
export function prepareResolveHumanTarget(
  context: Pick<IAutoMovieMotionHumanActionContext, "prepareAim" | "body">,
  target: IAutoMovieMotionTarget | undefined,
  place: IAutoMovieMotionHumanTarget.IDefault,
): (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanTarget.IPlace {
  const { body } = context;
  if (
    target === undefined ||
    (target.kind === "none" &&
      target.line === undefined &&
      target.range === undefined)
  ) {
    const fallback: ReturnType<typeof prepareHumanTargetFallback> =
      prepareHumanTargetFallback(body, place);
    return (
      _t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanTarget.IPlace => fallback(posture);
  }
  if (target.kind === "self") {
    const region: typeof target.region = target.region;
    const bone: AutoMovieHumanoidBone = body.surfaces.regions[region].bone;
    if (!isHumanTargetTrunk(bone))
      return (): never => {
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target",
        value: region,
        reason: `The region ${region} rides ${bone}, a limb bone a posture does not place; a self target is a region of the trunk or the head`,
        fix: "aim at a region of the trunk or the head",
      });
    };
    const surface: ReturnType<typeof prepareHumanTrunkRegion> =
      prepareHumanTrunkRegion({ body, region });
    return (
      _t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanTarget.IPlace => ({
      ...surface(posture),
      solid: true,
    });
  }
  const solid: boolean =
    target.kind === "person" ||
    target.kind === "prop" ||
    (target.kind === "point" && target.normal !== undefined);
  const aim: ReturnType<typeof context.prepareAim> =
    context.prepareAim(target);
  return (t: number): IAutoMovieMotionHumanTarget.IPlace => ({
    ...aim(t),
    solid,
  });
}
