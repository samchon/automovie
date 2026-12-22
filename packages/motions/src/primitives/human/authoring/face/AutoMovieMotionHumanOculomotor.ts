import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { stagedPlay } from "../../../../internal/facial-expression/stagedPlay";
import { blinkOperations } from "../../../../internal/oculomotor/blinkOperations";
import type { IBlinkStroke } from "../../../../internal/oculomotor/IBlinkStroke";
import { AutoMovieMotionHumanLook } from "../gaze/AutoMovieMotionHumanLook";

/**
 * Directorial blinks, winks and shifts of the eyes, each a play of its own over
 * the entered posture or a carrier.
 *
 * The spontaneous blinks of an `eyes` layer leave out any moment an action
 * closes the eyes, so no pause is declared here. How long a shift of the eyes
 * takes is the engine's main sequence, never a parameter.
 */
export namespace AutoMovieMotionHumanOculomotor {
  /** A plain closure, such as a natural or a slow blink. */
  export interface IPlainBlink extends IAutoMovieMotionHumanTemplateParams, IBlinkStroke {
    /** The kind. */
    readonly kind: "natural" | "slow";
  }

  /** Two quick closures, as in disbelief. */
  export interface IDoubleBlink extends IAutoMovieMotionHumanTemplateParams, IBlinkStroke {
    /** The kind. */
    readonly kind: "double";

    /** Seconds of open eyes between the two. */
    readonly gap: number;
  }

  /** Several partial closures, as in fluster or dust in the eye. */
  export interface IFlutterBlink extends IAutoMovieMotionHumanTemplateParams, IBlinkStroke {
    /** The kind. */
    readonly kind: "flutter";

    /** Seconds between two closures. */
    readonly gap: number;

    /** The closures, a whole number of at least one. */
    readonly count: number;

    /**
     * How far the lids close, from 0 to 1.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly closure: number;
  }

  /** One eye closes and the cheek of that side lifts. */
  export interface IWink extends IAutoMovieMotionHumanTemplateParams, IBlinkStroke {
    /** The kind. */
    readonly kind: "wink";

    /** The closing eye, the person's own side. */
    readonly side: AutoMovieHumanSide;

    /**
     * How far the other lid follows, from 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly sympathy: number;
  }

  /** A deliberate closure of the lids. */
  export type IBlink = IPlainBlink | IDoubleBlink | IFlutterBlink | IWink;

  /**
   * Seconds and shares of each kind of blink. The numbers are authored choices:
   * a natural blink closes faster than it opens.
   */
  export const BLINKS = {
    /** An ordinary blink. */
    natural: { kind: "natural", close: 0.075, dwell: 0.02, open: 0.155 },

    /** Fatigue, patience or resignation. */
    slow: { kind: "slow", close: 0.18, dwell: 0.3, open: 0.26 },

    /** Disbelief. */
    double: { kind: "double", close: 0.075, dwell: 0.02, open: 0.155, gap: 0.22 },

    /** Fluster. */
    flutter: { kind: "flutter", close: 0.05, dwell: 0.01, open: 0.08, gap: 0.05, count: 3, closure: 0.7 },

    /** A playful wink, one eye and its cheek. */
    wink: { kind: "wink", close: 0.1, dwell: 0.12, open: 0.18, sympathy: 0.12 },
  } as const;

  /**
   * Close the lids once or several times, or wink.
   *
   * The face of the closed lids also tightens the lids and lifts the eyes a
   * little, and a wink lifts the cheek of its side; the weights are authored
   * choices.
   *
   * @param props The kind and its seconds.
   * @returns The play. A closure starts at `blink1Close`.
   */
  export function blink(props: IBlink): IAutoMovieMotionHumanPlay {
    const channels = props.kind === "wink"
      ? wink(props.side, props.sympathy)
      : lids(props.kind === "flutter" ? props.closure : 1);
    const count = props.kind === "double" ? 2 : props.kind === "flutter" ? props.count : 1;
    const gap = props.kind === "double" || props.kind === "flutter" ? props.gap : 0;
    const train = blinkOperations("blink", props, channels, count, gap, "end");
    return stagedPlay("blink", train.phases, [train.part], props.manner);
  }

  /** The face of both lids closed to a share. */
  function lids(closure: number) {
    return {
      eyeBlinkLeft: closure,
      eyeBlinkRight: closure,
      eyeSquintLeft: 0.1,
      eyeSquintRight: 0.1,
      browDownLeft: 0.05,
      browDownRight: 0.05,
      eyeLookUpLeft: 0.15,
      eyeLookUpRight: 0.15,
    };
  }

  /** The face of one lid closed, its cheek lifted and the other lid dipped. */
  function wink(side: AutoMovieHumanSide, sympathy: number) {
    return side === "left"
      ? { eyeBlinkLeft: 1, cheekSquintLeft: 0.5, eyeSquintLeft: 0.3, eyeBlinkRight: sympathy }
      : { eyeBlinkRight: 1, cheekSquintRight: 0.5, eyeSquintRight: 0.3, eyeBlinkLeft: sympathy };
  }

  /** What every shift of the gaze states. */
  export interface ISaccadeCommon extends IAutoMovieMotionHumanTemplateParams {
    /** What the eyes jump to. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** Seconds the gaze stays on it. */
    readonly hold: number;

    /**
     * A closure that starts with the jump, such as {@link BLINKS}`.natural`.
     * Absent: the eyes stay open.
     */
    readonly blink?: IPlainBlink;
  }

  /**
   * A shift of the eyes: `eyeOnly` turns the eyes and leaves the head,
   * `eyeLeadHead` turns the eyes first and the head after, `glimpseAndReturn`
   * turns the eyes and takes them back after `hold` seconds.
   */
  export type ISaccade =
    | (ISaccadeCommon & { readonly mode: "eyeOnly" | "eyeLeadHead" })
    | (ISaccadeCommon & {
      readonly mode: "glimpseAndReturn";

      /** Seconds after the return before the play ends. */
      readonly rest: number;
    });

  /**
   * Jump the eyes to a target.
   *
   * The engine takes the eyes' time from the main sequence and keeps the head's
   * share behind them; an unforeseen target, the cue `seen`, starts the head a
   * little after the eyes.
   *
   * @param props The target, the mode and the seconds.
   * @returns The play. The eyes leave at `start` and a glimpse turns back at
   *   `back`.
   */
  export function saccade(props: ISaccade): IAutoMovieMotionHumanPlay {
    const { target, hold, blink, manner } = props;
    const gaze = AutoMovieMotionHumanLook.at<string>({
      target,
      start: "start",
      end: props.mode === "glimpseAndReturn" ? "back" : "end",
      recruit: props.mode === "eyeLeadHead" ? "head" : "eyes",
      ...(props.mode === "eyeLeadHead" ? { cue: "seen" as const } : {}),
    });
    const train = blink === undefined
      ? undefined
      : blinkOperations("blink", blink, lids(1), 1, 0, "settle");
    return stagedPlay("saccade", [
      ...(train === undefined || blink === undefined
        ? [{ name: "look", length: hold }]
        : [
          ...train.phases,
          { name: "settle", length: hold - blink.close - blink.dwell - blink.open },
        ]),
      ...(props.mode === "glimpseAndReturn" ? [{ name: "back", length: props.rest }] : []),
    ], [gaze, ...(train === undefined ? [] : [train.part])], manner);
  }
}
