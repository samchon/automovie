import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanArmObstacle } from "../arm-trajectory/kinematics/IHumanArmObstacle";
import { prepareArmRetry } from "../arm-trajectory/solver/prepareArmRetry";
import { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";
import type { IHumanReachPartnerStation } from "./IHumanReachPartnerStation";
import { prepareHumanReachPartnerClearance } from "./prepareHumanReachPartnerClearance";

/**
 * Share the placed partner across one touch's alternative arm paths.
 *
 * Each trial must resolve the performer and read its frames for placement
 * dependencies and notices. A fresh reader can still yield identical world
 * transforms. Only those transforms determine the placed rest partition.
 */
export function prepareHumanReachPartnerTrials(
  base: IAutoMovieMotionHumanActionContext,
  site: IAutoMovieMotionTargetPerson,
): typeof prepareHumanReachPartnerClearance {
  const { subject, region }: IAutoMovieMotionTargetPerson = site;
  const retry = prepareArmRetry();
  const { offset, body: own, performer, notice, tempo }: IAutoMovieMotionHumanActionContext = base;
  const hand: number = own.measure.hand;
  interface IStation {
    transforms: Float64Array;
    placed: IHumanReachPartnerStation;
  }
  const stations: Map<number, IStation> = new Map();
  let body: IAutoMovieMotionHumanPerformerReader["body"] | undefined;
  let place: ReturnType<typeof prepareTouchPartnerRest>;
  function placed(
    time: number,
    frame: IAutoMovieResolvedBones,
  ): IHumanReachPartnerStation {
    const previous: IStation | undefined = stations.get(time);
    // One bone index (zero for absent) and seven world components per slot. Never
    // compare a live reader's arrays by identity or retain its scratch.
    const size: number = frame.length * 8;
    const transforms: Float64Array = previous?.transforms.length === size
      ? previous.transforms
      : new Float64Array(size);
    let same: boolean = transforms === previous?.transforms;
    for (let i: number = 0; i < frame.length; ++i) {
      const bone: IAutoMovieResolvedBone | undefined = frame[i];
      const k: number = i * 8;
      if (bone === undefined) {
        if (transforms[k] === 0) continue;
        if (same) stations.delete(time);
        same = false;
        transforms[k] = 0;
        continue;
      }
      const { worldPosition: p, worldRotation: q }: IAutoMovieResolvedBone = bone;
      const index: number = AutoMovieCoreBoneIndex[bone.bone] + 1;
      if (same && transforms[k] === index &&
          Object.is(transforms[k + 1], p.x) && Object.is(transforms[k + 2], p.y) &&
          Object.is(transforms[k + 3], p.z) && Object.is(transforms[k + 4], q.x) &&
          Object.is(transforms[k + 5], q.y) && Object.is(transforms[k + 6], q.z) &&
          Object.is(transforms[k + 7], q.w)) continue;
      if (same) stations.delete(time);
      same = false;
      transforms[k] = index;
      transforms[k + 1] = p.x;
      transforms[k + 2] = p.y;
      transforms[k + 3] = p.z;
      transforms[k + 4] = q.x;
      transforms[k + 5] = q.y;
      transforms[k + 6] = q.z;
      transforms[k + 7] = q.w;
    }
    if (same) return previous!.placed;
    const profile: IHumanArmObstacle[] = [];
    const station: IHumanReachPartnerStation = {
      obstacles: place(frame)(profile),
      profile,
    };
    stations.set(time, { transforms, placed: station });
    return station;
  }
  return (
    context: IAutoMovieMotionHumanActionContext,
    partner: IAutoMovieMotionHumanPerformerReader,
    target: IAutoMovieMotionTargetPerson | undefined,
  ): IHumanReachPartnerClearance => {
    if (target?.subject !== subject || target.region !== region ||
        context.offset !== offset || context.tempo !== tempo ||
        context.body !== own || context.body.measure.hand !== hand ||
        context.performer !== performer || context.notice !== notice ||
        (body !== undefined && body !== partner.body))
      return prepareHumanReachPartnerClearance(context, partner, target);
    if (body === undefined) {
      body = partner.body;
      place = prepareTouchPartnerRest(body, body.colliders.bones, region, hand);
    }
    return {
      ...prepareHumanReachPartnerClearance(context, partner, target, placed),
      retry,
    };
  };
}
