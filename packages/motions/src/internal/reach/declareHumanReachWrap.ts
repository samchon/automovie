import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** Lay one palm on the partner's chest from behind, clear of the rest of them. */
export function declareHumanReachWrap<Instant extends string>(
  props: IAutoMovieMotionHumanReach.IWrap<Instant>,
): IAutoMovieMotionHumanPartReachArm<Instant> {
  const { partner, side, time, end, back, clearance }: IAutoMovieMotionHumanReach.IWrap<Instant> = props;
  const region: AutoMovieHumanoidRegion =
    side === "left" ? "chestLeft" : "chestRight";
  return {
    type: "reachArm",
    props: {
      side,
      shape: "flat",
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "hand", side, surface: "palm" },
            target: { type: "site", entity: partner, site: region },
            align: "contact",
          },
          start: time,
          ...(end === undefined ? {} : { end }),
        },
      ],
      ...(back === undefined ? {} : { back }),
      keep: {
        subjects: [{ type: "performer", subject: partner }],
        onPartner: { kind: "person", subject: partner, region },
        ...(clearance === undefined ? {} : { clearance }),
      },
    },
  };
}
