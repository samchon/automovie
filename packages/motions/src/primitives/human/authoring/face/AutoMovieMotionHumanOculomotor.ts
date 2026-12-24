import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanSide,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import type { IFacialSided } from "../../../../internal/facial-expression/IFacialSided";
import { facialRecipe } from "../../../../internal/facial-expression/facialRecipe";
import { sidedRecipe } from "../../../../internal/facial-expression/sidedRecipe";
import { stagedPlay } from "../../../../internal/facial-expression/stagedPlay";
import type { IBlinkStroke } from "../../../../internal/oculomotor/IBlinkStroke";
import { blinkOperations } from "../../../../internal/oculomotor/blinkOperations";
import { AutoMovieMotionHumanLook } from "../gaze/AutoMovieMotionHumanLook";

/**
 * Directorial blinks, winks and shifts of the eyes, each a play of its own over
 * the entered posture or a carrier.
 *
 * The spontaneous blinks of an `eyes` layer leave out any moment an action
 * closes the eyes, and its `saccadeBlinkCoupling` lets a large shift take a
 * blink with it. How long a shift of the eyes takes is the engine's main
 * sequence, never a parameter.
 */
export namespace AutoMovieMotionHumanOculomotor {
  /** The face of the closed lids and the seconds of one closure. */
  export interface IClosure
    extends IAutoMovieMotionHumanTemplateParams, IBlinkStroke {
    /** The weight of each channel while the lids are down. */
    readonly lids: Readonly<Partial<Record<AutoMovieFacialControlChannel, number>>>;
  }

  /** A plain closure, such as a natural or a slow blink. */
  export interface IPlainBlink extends IClosure {
    /** The kind. */
    readonly kind: "natural" | "slow";
  }

  /** Two quick closures, as in disbelief. */
  export interface IDoubleBlink extends IClosure {
    /** The kind. */
    readonly kind: "double";

    /** Seconds of open eyes between the two. */
    readonly gap: number;
  }

  /** Several partial closures, as in fluster or dust in the eye. */
  export interface IFlutterBlink extends IClosure {
    /** The kind. */
    readonly kind: "flutter";

    /** Seconds between two closures. */
    readonly gap: number;

    /** The closures, a whole number of at least one. */
    readonly count: number;
  }

  /** One eye closes and the cheek of that side lifts. */
  export interface IWink
    extends IAutoMovieMotionHumanTemplateParams, IBlinkStroke {
    /** The kind. */
    readonly kind: "wink";

    /** The closing eye, the person's own side. */
    readonly side: AutoMovieHumanSide;

    /** The closed lid and its cheek on the leading side, and how far the other lid follows. */
    readonly shape: IFacialSided;
  }

  /** A deliberate closure of the lids. */
  export type IBlink = IPlainBlink | IDoubleBlink | IFlutterBlink | IWink;

  /**
   * The face of closed lids: the lids tighten, the brows sink and the eyes lift
   * a little under them. The weights are authored choices.
   */
  export const CLOSED = {
    eyeBlinkLeft: 1,
    eyeBlinkRight: 1,
    eyeSquintLeft: 0.1,
    eyeSquintRight: 0.1,
    browDownLeft: 0.05,
    browDownRight: 0.05,
    eyeLookUpLeft: 0.15,
    eyeLookUpRight: 0.15,
  } as const;

  /**
   * Seconds and faces of each kind of blink. The numbers are authored choices: a
   * natural blink takes about a quarter of a second and closes in clearly less
   * time than it opens.
   *
   * @see https://pubmed.ncbi.nlm.nih.gov/18565090/
   */
  export const BLINKS = {
    /** An ordinary blink. */
    natural: { kind: "natural", close: 0.075, dwell: 0.02, open: 0.155, lids: CLOSED },

    /** Fatigue, patience or resignation. */
    slow: { kind: "slow", close: 0.18, dwell: 0.3, open: 0.26, lids: CLOSED },

    /** Disbelief. */
    double: { kind: "double", close: 0.075, dwell: 0.02, open: 0.155, gap: 0.22, lids: CLOSED },

    /** Fluster; the lids do not quite meet. */
    flutter: {
      kind: "flutter", close: 0.05, dwell: 0.01, open: 0.08, gap: 0.05, count: 3,
      lids: { eyeBlinkLeft: 0.7, eyeBlinkRight: 0.7, eyeSquintLeft: 0.1, eyeSquintRight: 0.1 },
    },

    /** A playful wink, one eye and its cheek. */
    wink: {
      kind: "wink", close: 0.1, dwell: 0.12, open: 0.18,
      shape: {
        leading: { eyeBlink: 1, cheekSquint: 0.5, eyeSquint: 0.3 },
        following: { eyeBlink: 0.12 },
        central: {},
      },
    },
  } as const;

  /**
   * Close the lids once or several times, or wink.
   *
   * @param props The kind, its seconds and the face of the closed lids.
   * @returns The play. A closure starts at `blink1Close`, is shut at
   *   `blink1Shut` and opens from `blink1Open`.
   */
  export function blink(props: IBlink): IAutoMovieMotionHumanPlay {
    const face: IAutoMovieExpressionRecipe = props.kind === "wink"
      ? sidedRecipe("wink", props.side, props.shape)
      : facialRecipe("blink", props.lids);
    const count = props.kind === "double"
      ? 2
      : props.kind === "flutter"
        ? props.count
        : 1;
    const gap = props.kind === "double" || props.kind === "flutter"
      ? props.gap
      : 0;
    const train = blinkOperations(
      "blink",
      props,
      face.channels,
      count,
      gap,
      "end",
    );
    return stagedPlay("blink", train.phases, [train.part], props.manner);
  }

  /** What every shift of the gaze states. */
  export interface ISaccadeCommon extends IAutoMovieMotionHumanTemplateParams {
    /** What the eyes jump to. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** Seconds the gaze stays on it, counted from the jump, or from the end of a {@link blink}. */
    readonly hold: number;

    /** Seconds in which the head and the eyes come back. */
    readonly back: number;

    /**
     * A closure that starts with the jump, such as {@link BLINKS}`.natural`.
     * Absent: the eyes stay open.
     */
    readonly blink?: IPlainBlink;
  }

  /**
   * A shift of the eyes: `eyeOnly` turns the eyes and leaves the head, which
   * people do for a target within about fifteen degrees; `eyeLeadHead` turns the
   * eyes first and the head after; `glimpseAndReturn` turns the eyes alone, takes
   * them back and rests.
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
   * @returns The play. The eyes leave at `start`, arrive at `gazeOn` and start
   *   back at `back`.
   */
  export function saccade(props: ISaccade): IAutoMovieMotionHumanPlay {
    const { target, hold, back, blink, manner } = props;
    const glimpse = props.mode === "glimpseAndReturn";
    const home = glimpse ? "home" : "end";
    const gaze = AutoMovieMotionHumanLook.at<string>({
      target,
      start: "start",
      end: home,
      fall: { start: "back", end: home },
      arrival: "gazeOn",
      recruit: props.mode === "eyeLeadHead" ? "head" : "eyes",
      ...(props.mode === "eyeLeadHead" ? { cue: "seen" as const } : {}),
    });
    const train = blink === undefined
      ? undefined
      : blinkOperations("blink", blink, blink.lids, 1, 0, "settle");
    return stagedPlay(
      "saccade",
      [
        ...(train === undefined ? [] : train.phases),
        { name: "settle", length: hold },
        { name: "back", length: back },
        ...(glimpse ? [{ name: "home", length: props.rest }] : []),
      ],
      [gaze, ...(train === undefined ? [] : [train.part])],
      manner,
    );
  }
}
