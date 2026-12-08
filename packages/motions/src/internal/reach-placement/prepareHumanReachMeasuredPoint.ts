import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDefaults,
} from "../../authoring/AutoMovieMotionHumanDefaults";
import {
  prepareHumanTrunkPoseTip,
} from "../trunk-pose/prepareHumanTrunkPoseTip";
import type {
  IHumanReachMeasuredPoint as IMeasuredPoint,
} from "./IHumanReachMeasuredPoint";
import type { IHumanReachMeasuring as IMeasuring } from "./IHumanReachMeasuring";
import { admitHumanMeasuredReach as admittedReach } from "./admitHumanMeasuredReach";
import { prepareCheckHumanReach } from "./prepareCheckHumanReach";
import { readHumanDefaultNumber as numeric } from "./readHumanDefaultNumber";
import {
  readHumanReachEntryEffector as effectorAtEntry,
} from "./readHumanReachEntryEffector";

/**
 * The measurement that both declared targets and sampled points use: from the
 * limb's root on the entry posture, or on the posture a caller gives (the body
 * the parts beneath carry at the measured second), where the entry effector
 * is carried by the root's displacement before its travel is read.
 */
export function prepareHumanReachMeasuredPoint(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): (
  point: IAutoMovieVector3,
  under?: IAutoMovieMotionHumanPosture,
) => IMeasuredPoint {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const { limb } = props;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, limb);
  const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
    prepareHumanTrunkPoseTip(body);
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const stood: IAutoMovieVector3 = effectorAtEntry(context, props);
  const read: IAutoMovieMotionHumanDefault.IUse[] = [];
  const reach: number = admittedReach(context, props, read, stood);
  const shoulder: IAutoMovieVector3 = check(posture, stood).root;
  const leaned: IAutoMovieMotionHumanDefault.IValued | undefined = arm
    ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.lean" })
    : undefined;
  const uses: readonly IAutoMovieMotionHumanDefault.IUse[] =
    leaned === undefined ? read : [...read, leaned.use];
  return (
    point: IAutoMovieVector3,
    under?: IAutoMovieMotionHumanPosture,
  ): IMeasuredPoint => {
    const root: IAutoMovieVector3 =
      under === undefined ? shoulder : check(under, point).root;
    const distance: number = AutoMovieEngineVector3.distance(root, point);
    const slack: number = reach - distance;
    // The effector rides its root's displacement on the body beneath (a step,
    // a lean), so its travel is the run the limb itself makes.
    const travel: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineVector3.add(
          stood,
          AutoMovieEngineVector3.subtract(root, shoulder),
        ),
      ),
    );
    if (slack >= 0 || leaned === undefined)
      return {
        measured: {
          distance,
          reach,
          slack,
          lean: 0,
          step: slack >= 0 ? 0 : -slack,
          travel,
        },
        uses: read,
      };
    const limit: number = numeric(leaned);
    function short(pitch: number): number {
      return check(tip(under ?? posture, pitch, 0), point).distance - reach;
    }
    const left: number = short(limit);
    if (left > 0)
      return {
        measured: { distance, reach, slack, lean: limit, step: left, travel },
        uses,
      };
    let low: number = 0;
    let high: number = limit;
    while (high - low > 0.01) {
      const middle: number = (low + high) / 2;
      if (short(middle) <= 0) high = middle;
      else low = middle;
    }
    return {
      measured: { distance, reach, slack, lean: high, step: 0, travel },
      uses,
    };
  };
}
