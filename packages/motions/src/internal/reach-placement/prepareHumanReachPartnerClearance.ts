import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";
import { prepareHumanKeptReachAdmission } from "./prepareHumanKeptReachAdmission";

/** The partner's placed obstacles and the region a hand can rest on. */
export function prepareHumanReachPartnerClearance(
  context: IAutoMovieMotionHumanActionContext,
  partner: IAutoMovieMotionHumanPerformerReader,
  region: IAutoMovieMotionTargetPerson["region"] | undefined,
): IHumanReachPartnerClearance {
  const offset: number = context.offset;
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
  interface IStation {
    frame: IAutoMovieResolvedBones;
    obstacles: ReturnType<IHumanReachPartnerClearance["at"]>;
  }
  const stations: Map<number, IStation> = new Map();
  type Admission = ReturnType<typeof prepareHumanKeptReachAdmission>;
  const admissions: Partial<Record<AutoMovieHumanSide, Admission>> = {};
  function bones(t: number): IAutoMovieResolvedBones {
    return stations.get(t)?.frame ?? read(offset + t);
  }
  return {
    admission(side: AutoMovieHumanSide): Admission {
      admissions[side] ??= prepareHumanKeptReachAdmission(context, side, partner, bones);
      return admissions[side];
    },
    at(t: number): ReturnType<ReturnType<typeof place>> {
      const station: IStation | undefined = stations.get(t);
      if (station !== undefined) return station.obstacles;
      const frame: IAutoMovieResolvedBones = read(offset + t);
      const obstacles: IStation["obstacles"] = place(frame)();
      stations.set(t, { frame, obstacles });
      return obstacles;
    },
  };
}
