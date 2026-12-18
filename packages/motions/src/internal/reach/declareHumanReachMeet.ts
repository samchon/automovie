import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

/** Lay the left hand at the site and the right hand on the left. */
export function declareHumanReachMeet<Instant extends string>(
  props: IAutoMovieMotionHumanReach.IMeet<Instant>,
): IAutoMovieMotionHumanPartReachBoth<Instant> {
  const { site, contact, times }: IAutoMovieMotionHumanReach.IMeet<Instant> = props;
  const tips: boolean = contact === "fingertips";
  const clasp: boolean = contact === "clasp";
  // The site's +X is the body's left, so the left surface faces its -X.
  const inward: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: site,
    toward: {
      type: "offset",
      of: site,
      transform: {
        position: { x: -1, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    roll: site,
  };
  const window: Pick<IAutoMovieMotionHumanReach.IArm<Instant>, "shape"> &
    Partial<Pick<IAutoMovieMotionHumanReach.IArm<Instant>, "back">> = {
    shape: tips ? "point" : "flat",
    ...(times.back === undefined ? {} : { back: times.back }),
  };
  const held: { start: Instant; end?: Instant } = {
    start: times.contact,
    ...(times.release === undefined ? {} : { end: times.release }),
  };
  return {
    type: "reachBoth",
    props: {
      left: {
        ...window,
        side: "left",
        stages: [
          {
            type: "goal",
            goal: {
              effector: {
                type: "hand",
                side: "left",
                surface: clasp ? "handBack" : tips ? "indexTip" : "palm",
              },
              target: clasp ? site : inward,
              align: "frame",
            },
            ...held,
          },
        ],
      },
      right: {
        ...window,
        side: "right",
        stages: [
          {
            type: "goal",
            goal: {
              effector: {
                type: "hand",
                side: "right",
                surface: tips ? "indexTip" : "palm",
              },
              target: {
                type: "site",
                site: clasp ? "handBackLeft" : tips ? "indexTipLeft" : "palmLeft",
              },
              align: "contact",
            },
            ...held,
          },
        ],
      },
    },
  };
}
