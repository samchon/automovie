import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanThrowObjectLever,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { actBySide } from "../guard-pose/actBySide";
import { performLayered } from "../layered-action/performLayered";
import { armLengths, releaseWrist } from "./releaseWrist";
import { THROW_CUTS } from "./THROW_CUTS";
import { THROW_STYLES, type IThrowStyle } from "./THROW_STYLES";

/** One styled throw from planted feet. */
export interface IThrowDelivery {
  /** The throwing hand, or what decides it. */
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;

  /** The thrown prop; what the throwing hand holds when absent. */
  prop?: string;

  /** Where the prop passes. */
  target: IAutoMovieMotionFrameTarget;

  /** The style. */
  style: IAutoMovieMotionHumanThrowObjectForm.Style;

  /** Degrees above the horizontal instead of the style's. */
  angle?: number;

  /** How the prop turns in flight. */
  attitude?: IAutoMovieMotionHumanCustody.ILaunch["attitude"];

  /** The held implement whose point the prop leaves from. */
  implement?: IAutoMovieMotionHumanThrowObjectLever.IImplement;
}

/** Wind up, release the held prop toward the target and recover. */
export function playThrow(
  context: IAutoMovieMotionHumanActionContext,
  delivery: IThrowDelivery,
): ReturnType<typeof performLayered> {
  const { side, implement, attitude }: IThrowDelivery = delivery;
  const style: IThrowStyle = THROW_STYLES[delivery.style];
  const name: string = `throwObject.${delivery.style}`;
  function byHand(
    act: (
      side: AutoMovieHumanSide,
    ) => IAutoMovieMotionHumanOperand<"start" | "release" | "end">,
  ): IAutoMovieMotionHumanOperand<"start" | "release" | "end"> {
    return typeof side === "string" ? act(side) : actBySide(side, act);
  }
  return performLayered(context, {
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
        const prop: string | undefined =
          delivery.prop ?? context.entry.holds[hand];
        return AutoMovieMotionHumanCustody.prepareLaunch({
          ...(prop === undefined ? {} : { prop }),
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
              AutoMovieMotionHumanHand.shape({
                side: hand,
                shape: "flat",
                start: "release",
              })),
          ]
        : [],
  });
}
