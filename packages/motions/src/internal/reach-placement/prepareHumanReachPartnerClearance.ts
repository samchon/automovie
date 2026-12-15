import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanArmObstacle } from "../arm-trajectory/kinematics/IHumanArmObstacle";
import type { IEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareEnteringFrame } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareTouchPartnerRest } from "../partner-contact/prepareTouchPartnerRest";
import type { IHumanReachPartnerClearance } from "./IHumanReachPartnerClearance";
import type { IHumanReachPartnerStation } from "./IHumanReachPartnerStation";
import { prepareHumanKeptReachAdmission } from "./prepareHumanKeptReachAdmission";

/** The partner's placed obstacles and the region a hand can rest on. */
export function prepareHumanReachPartnerClearance(
  context: IAutoMovieMotionHumanActionContext,
  partner: IAutoMovieMotionHumanPerformerReader,
  target: IAutoMovieMotionTargetPerson | undefined,
  shared?: (time: number, frame: IAutoMovieResolvedBones) => IHumanReachPartnerStation,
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
  const stations: Map<number, IHumanReachPartnerStation> = new Map();
  type Admission = ReturnType<typeof prepareHumanKeptReachAdmission>;
  const admissions: Partial<Record<AutoMovieHumanSide, Admission>> = {};
  let entering: ReturnType<typeof prepareEnteringFrame> | undefined;
  let placeProbe: ReturnType<typeof prepareHumanColliderPlacement> | undefined;
  function audit(t: number): IEnteringFrame {
    const station: IHumanReachPartnerStation | undefined = stations.get(t);
    if (station?.entering !== undefined) return station.entering;
    entering ??= prepareEnteringFrame(partner.body.tangle);
    if (station !== undefined) return (station.entering = entering(station.profile));
    placeProbe ??= prepareHumanColliderPlacement(partner.body);
    return entering(placeProbe(read(offset + t)));
  }
  return {
    admission(side: AutoMovieHumanSide): Admission {
      admissions[side] ??= prepareHumanKeptReachAdmission(context, side, partner, audit);
      return admissions[side];
    },
    at(t: number): IHumanReachPartnerStation["obstacles"] {
      const station: IHumanReachPartnerStation | undefined = stations.get(t);
      if (station !== undefined) return station.obstacles;
      const frame: IAutoMovieResolvedBones = read(offset + t);
      let placed: IHumanReachPartnerStation;
      if (shared === undefined) {
        const profile: IHumanArmObstacle[] = [];
        placed = { obstacles: place!(frame)(profile), profile };
      } else placed = shared(t, frame);
      stations.set(t, placed);
      return placed.obstacles;
    },
  };
}
