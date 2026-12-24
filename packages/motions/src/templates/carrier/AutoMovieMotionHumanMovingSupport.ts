import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep as Step } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Actions for a performer borne by a moving prop. */
export namespace AutoMovieMotionHumanMovingSupport {
  /** A quiet standing ride on one level deck. */
  export interface IRide {
    /** Scene subject of the prop already bearing both soles. */
    carrier: string;

    /** Named deck plane for a passenger starting on the carrier. */
    deck?: string;

    /** Ride duration in seconds, fixed and greater than zero. */
    duration: number;

    /** Stance sway in metres RMS. Zero requests a rigid stance. */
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
     * Positive seconds on the destination before the action ends. A ride that cuts in
     * after the landing lets the motion left in the body die away over as many.
     *
     * @exclusiveMinimum 0
     */
    settle: number;
  }

  /** Keep each foot in its destination frame from its own landing onward. */
  export function supportTransfer(
    { approach, transfer, settle, ...support }: ITransfer,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "supportTransfer",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "cross", operation: "board" }, parts: [],
        policy: { decisive: "boarded" },
      },
      binding: {
        timing: {
          phases: [
            { name: "lift", length: approach, fixed: true, event: false },
            { name: "lead", length: transfer, fixed: true, event: false },
            { name: "boarded", length: settle, fixed: true, event: false },
          ],
        },
        operands: { cross: Step.board({ ...support, start: "lift", time: "lead", end: "boarded" }) },
        interrupts: {
          // A ride that takes over sooner lets the body come to rest in the same seconds.
          rideMovingSupport: [{
            window: { start: "boarded", end: 1 }, kind: "inertialize", entry: 0, blend: settle, keep: ["stanceFoot"],
          }],
        },
      },
    };
  }

  /** Keep both soles on the carrier while leaving the head, hands and trunk turn free. */
  export function ride(
    { carrier, deck, duration, sway }: IRide,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "rideMovingSupport",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "deck", operation: "stand" },
        parts: [],
        policy: {
          yields: [
            "leftArm",
            "rightArm",
            "leftHand",
            "rightHand",
            "head",
            "trunkTurn",
          ],
        },
      },
      binding: {
        timing: {
          phases: [{ name: "riding", length: duration, fixed: true }],
          names: { end: "rideEnd" },
        },
        operands: {
          deck: Base.stand({
            on: carrier,
            ...(deck === undefined ? {} : { deck }),
            ...(sway === undefined ? {} : { sway }),
          }),
        },
        interrupts: {
          rideMovingSupport: [
            {
              window: { start: "rideEnd", end: 1 },
              kind: "redirect",
              entry: 0,
              keep: ["stanceFoot"],
            },
          ],
        },
      },
    };
  }
}
