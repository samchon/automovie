import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { armLengths } from "./armLengths";
import { releaseWrist } from "./releaseWrist";
import { THROW_CUTS } from "./THROW_CUTS";
import { THROW_STYLES } from "./THROW_STYLES";
import type { IThrowStyle } from "./IThrowStyle";
import type { IThrowDelivery } from "./IThrowDelivery";

type Instant = "start" | "deliver" | "release" | "end";

/** Wind up, release the held prop toward the target and recover. */
export function playThrow(
  context: IAutoMovieMotionHumanActionContext,
  delivery: IThrowDelivery,
): ReturnType<typeof performLayered> {
  const { side, implement, attitude }: IThrowDelivery = delivery;
  const style: IThrowStyle = THROW_STYLES[delivery.style];
  const name: string = `throwObject.${delivery.style}`;
  function byHand(
    act: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanOperand<Instant>,
  ): IAutoMovieMotionHumanOperand<Instant> {
    return typeof side === "string" ? act(side) : actBySide(side, act);
  }
  return performLayered<Instant>(context, {
    decisive: "release",
    interrupts: THROW_CUTS,
    timing: {
      phases: [
        {
          name: "deliver",
          length: {
            type: "range",
            range: {
              key: `${name}.deliver`,
              novice: 1.2 * style.deliver,
              elite: style.deliver,
              unit: "s",
              axis: "timing",
              scatter: [0.08, 0.03],
              source: {
                type: "provisional",
                missing: "wind-up to release times of one-handed throws by skill",
              },
            },
          },
          fixed: true,
          event: false,
        },
        { name: "release", length: 0.55, fixed: true },
      ],
    },
    limbs: [
      byHand((hand) => {
        return AutoMovieMotionHumanCustody.prepareLaunch({
          ...(delivery.prop === undefined
            ? { holding: true as const }
            : { prop: delivery.prop }),
          ...(implement === undefined ? {} : { from: implement }),
          ...(attitude === undefined ? {} : { attitude }),
          sides: [hand],
          time: "release",
          aim: {
            type: "angle",
            target: delivery.target,
            elevation: {
              type: "scattered",
              key: `${name}.elevation`,
              value: delivery.angle ?? style.elevation,
              deviation: {
                type: "range",
                range: {
                  key: `${name}.spread`,
                  novice: 6,
                  elite: 2.5,
                  unit: "degrees",
                  source: {
                    type: "provisional",
                    missing:
                      "release-angle variability of one-handed throws by skill",
                  },
                },
              },
              bound: style.bound,
            },
          },
          swing: {
            start: "start",
            landmark: "wrist",
            point: {
              type: "scattered",
              of: releaseWrist(hand, style.wrist),
              scatter: {
                type: "aimed",
                key: `${name}.wrist`,
                reach: armLengths(1),
                bound: armLengths(0.1),
                dimensions: 3,
              },
            },
            follow: armLengths(0.12),
            end: "end",
          },
        });
      }),
    ],
    // A hand on an implement keeps its hold as the prop leaves the point.
    effects:
      implement === undefined
        ? [
            byHand((hand) =>
              AutoMovieMotionHumanHand.shape<Instant>({
                side: hand,
                shape: "flat",
                start: "release",
              })),
          ]
        : [],
  });
}
