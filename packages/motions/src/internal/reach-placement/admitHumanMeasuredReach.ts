import type {
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import {
  measureHumanReachEffectorExtent as effectorExtent,
} from "./measureHumanReachEffectorExtent";
import { measureHumanReachMargin as marginReach } from "./measureHumanReachMargin";
import { readHumanDefaultNumber as numeric } from "./readHumanDefaultNumber";
import { readHumanReachDistalShare as distalShare } from "./readHumanReachDistalShare";

/**
 * The limb's reach within its margin, through the selected effector, or, for
 * an aligned end effector, to the end joint its goal lays
 * (`prepareHumanReachLaidEnd`), which the effector's extent does not lengthen.
 */
export function admitHumanMeasuredReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  stood?: IAutoMovieVector3,
): number {
  const { upperArm, forearm, thigh, shank }: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const upper: number = arm ? upperArm : thigh;
  const lower: number = arm ? forearm : shank;
  const share: number | undefined = distalShare(props.effector);
  if (share === 0) return upper;
  const bent: IAutoMovieMotionHumanDefault.IValued | undefined =
    props.margin === undefined
      ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" })
      : undefined;
  if (bent !== undefined) uses.push(bent.use);
  const margin: IAutoMovieMotionGoal.IMargin = props.margin ?? {
    type: "bend",
    least: numeric(bent!),
  };
  return share === undefined
    ? marginReach(margin, upper, lower) +
        (props.align === undefined ? effectorExtent(context, props, stood) : 0)
    : marginReach(margin, upper, share * lower);
}
