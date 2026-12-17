import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanRide,
} from "@automovie/interface";

import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { HUMAN_RIDE_POST } from "../rider-placement/riding/HUMAN_RIDE_POST";
import { HUMAN_RIDE_TAKE } from "../rider-placement/riding/HUMAN_RIDE_TAKE";
import { CARRIED_RIDE } from "./CARRIED_RIDE";
import { declareEquestrian } from "./declareEquestrian";

/**
 * Ride the entered seat, with the feet on their rests, the hands on their grips
 * and the rider's own movement over the saddle.
 */
export function seatedRide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
): ReturnType<typeof CARRIED_RIDE> {
  const {
    on,
    duration,
    rising,
    feet,
    placeFeet,
    seat,
    hands,
    equestrian,
  }: IAutoMovieMotionHumanRide.IParams = context.params;
  const takes: boolean = placeFeet === true || hands !== undefined;
  function site(id: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity: on, site: id };
  }
  function foot(
    side: AutoMovieHumanSide,
    rest: string | undefined,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    if (rest === undefined) return [];
    return [
      {
        type: "footPlant",
        props: {
          side,
          target:
            placeFeet === true
              ? site(rest)
              : {
                  type: "kept",
                  of: {
                    type: "site",
                    site: side === "left" ? "soleLeft" : "soleRight",
                  },
                  from: site(rest),
                  to: site(rest),
                },
          start: placeFeet === true ? "taken" : "start",
          end: "end",
          track: "live",
          fall: 0,
        },
      },
    ];
  }
  function hand(
    side: AutoMovieHumanSide,
    grip: string | undefined,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    if (grip === undefined) return [];
    return [
      {
        type: "gripOn",
        beneath: true,
        props: { target: site(grip), side, time: "taken", take: false },
      },
    ];
  }
  return CARRIED_RIDE(context, {
    timing: {
      phases: takes
        ? [
            {
              name: "riding",
              length: HUMAN_RIDE_TAKE,
              fixed: true,
              event: false,
            },
            {
              name: "taken",
              length: { type: "at", time: duration },
              event: false,
            },
          ]
        : [{ name: "riding", length: duration, fixed: true, event: false }],
    },
    operands: [
      {
        type: "ride",
        props: {
          site: seat === undefined ? { type: "root", entity: on } : site(seat),
          posture: "seat",
          share: 0,
        },
      },
    ],
    groups: [
      [
        ...foot("left", feet?.left),
        ...foot("right", feet?.right),
        ...hand("left", hands?.left),
        ...hand("right", hands?.right),
        ...(rising === undefined
          ? []
          : [
              {
                type: "seatCycle",
                props: { cycle: rising, offset: { lift: HUMAN_RIDE_POST } },
              } as const,
            ]),
        ...(equestrian === undefined ? [] : declareEquestrian(equestrian)),
      ],
    ],
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    yields: UPPER_BODY_YIELDS,
  });
}
