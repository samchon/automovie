import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";

/** The partner's placed obstacles and the region a hand can rest on. */
export function prepareHumanReachPartnerClearance(
  context: IAutoMovieMotionHumanActionContext,
  partner: IAutoMovieMotionHumanPerformerReader,
  region: IAutoMovieMotionTargetPerson["region"] | undefined,
): IHumanReachPartnerClearance {
  const read: ReturnType<typeof partner.prepareBones> = partner.prepareBones(
    partner.body.colliders.bones,
  );
  const place: ReturnType<typeof prepareTouchPartnerRest> = prepareTouchPartnerRest(
    partner.body,
    partner.body.colliders.bones,
    region ?? [],
    context.body.measure.hand,
  );
  // Only planning stations are retained. The quarter-interval audit
  // consumes those exact frames and streams its other probes directly.
  const stations: Map<number, IAutoMovieResolvedBones> = new Map();
  function bones(t: number): IAutoMovieResolvedBones {
    return stations.get(t) ?? read(context.offset + t);
  }
  return {
    bones,
    at(t: number): ReturnType<ReturnType<typeof place>> {
      const frame: IAutoMovieResolvedBones = bones(t);
      stations.set(t, frame);
      return place(frame)();
    },
  };
}
