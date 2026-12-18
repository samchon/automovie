import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { CARRIER_BOARDING } from "../../internal/carrier/CARRIER_BOARDING";
import { CARRIER_STAND } from "../../internal/carrier/CARRIER_STAND";
import { TRANSFER_CUTS } from "../../internal/moving-support/TRANSFER_CUTS";

/** Actions for a performer borne by a moving prop. */
export namespace AutoMovieMotionHumanMovingSupport {
  /** A quiet standing ride on one level deck. */
  export interface IRide {
    /** Scene subject of the prop already bearing both soles. */
    carrier: string;

    /** Ride duration in seconds, fixed and greater than zero. */
    duration: number;

    /** Stance sway in metres RMS. Omit for the standing command's skill-scaled sway. */
    sway?: number;
  }

  /** Standing transfer with one planned destination per foot. */
  export interface ITransfer extends Pick<
    IAutoMovieMotionHumanStep.IBoard,
    "onto" | "lead" | "hands"
  > {
    /** Seconds from the first lift to the leading foot's landing. */
    approach: number;

    /** Seconds from lead landing to trailing landing. */
    transfer: number;

    /**
     * Positive seconds on the destination before the action ends.
     *
     * @exclusiveMinimum 0
     */
    settle: number;
  }

  /**
   * Step onto or off a moving deck while remaining upright.
   *
   * Stage the landing of each foot in its own support frame. Both feet
   * enter planted. The leading foot lands at `lead`, then the other lands
   * at the decisive `boarded`. The feet keep their destination plants
   * over `settle`. On one shared carrier, a cut to a standing ride opens
   * after the transfer.
   *
   * @param context The entered stance, destinations and phase lengths.
   * @returns The moving-support steps, live plants and optional rail grips.
   * @mechanics delegated
   */
  export function supportTransfer(
    context: IAutoMovieMotionHumanActionContext<ITransfer>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { approach, transfer, settle, ...support }: ITransfer =
      context.params;
    return CARRIER_BOARDING(context, {
      timing: {
        phases: [
          { name: "lift", length: approach, fixed: true, event: false },
          { name: "lead", length: transfer, fixed: true, event: false },
          { name: "boarded", length: settle, fixed: true, event: false },
        ],
      },
      operands: [
        {
          type: "board",
          props: { ...support, start: "lift", time: "lead", end: "boarded" },
        },
      ],
      decisive: "boarded",
      interrupts: TRANSFER_CUTS,
    });
  }

  /**
   * Ride a moving deck while standing on both feet.
   *
   * Enter with both soles already flat on the same deck and neither hand
   * bearing on a support; carried props in hand stay held and upper-body
   * channels (`leftArm`, `rightArm`, `leftHand`, `rightHand`, `head`,
   * `trunkTurn`) are yielded to overlays. The stand keeps the feet in the
   * deck's frame and settles the pelvis over them. Stage a single rigid deck
   * with its surface level at entry.
   *
   * `riding` marks entry on the carrier. `rideEnd` marks the authored end,
   * where a continuation under `rideMovingSupport` keeps the stance plant.
   * Skill and seed affect the shared standing sway and leave the cues fixed.
   *
   * @param context The standing occurrence and the carrier's scene subject.
   * @returns The timed stance, both carrier plants, upper-body yields and the
   *   continuation cut.
   * @see AutoMovieMotionHumanBase.stand
   * @mechanics delegated
   */
  export function ride(
    context: IAutoMovieMotionHumanActionContext<IRide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { carrier, duration, sway }: IRide = context.params;
    return CARRIER_STAND(context, {
      timing: {
        phases: [{ name: "riding", length: duration, fixed: true }],
        names: { end: "rideEnd" },
      },
      operands: [{ type: "stand", props: { on: carrier, sway } }],
    });
  }
}
