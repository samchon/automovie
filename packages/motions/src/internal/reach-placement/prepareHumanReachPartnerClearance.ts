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
  target: IAutoMovieMotionTargetPerson | undefined,
  shared?: (time: number, frame: IAutoMovieResolvedBones) => ReturnType<IHumanReachPartnerClearance["at"]>,
): IHumanReachPartnerClearance {
  const offset: number = context.offset;
  const read: ReturnType<typeof partner.prepareBones> = partner.prepareBones(
    partner.body.colliders.bones,
  );
  const place: ReturnType<typeof prepareTouchPartnerRest> | undefined =
    shared === undefined
      ? prepareTouchPartnerRest(
          partner.body,
          partner.body.colliders.bones,
          target?.region ?? [],
          context.body.measure.hand,
        )
      : undefined;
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
    at(t: number): IStation["obstacles"] {
      const station: IStation | undefined = stations.get(t);
      if (station !== undefined) return station.obstacles;
      const frame: IAutoMovieResolvedBones = read(offset + t);
      const obstacles: IStation["obstacles"] =
        shared === undefined ? place!(frame)() : shared(t, frame);
      stations.set(t, { frame, obstacles });
      return obstacles;
    },
  };
}
