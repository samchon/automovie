import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { IWorkBeat } from "./IWorkBeat";
import { handWay } from "./handWay";

/**
 * Slide fingertips over a trackpad from a wrist that rests beside it.
 *
 * @param props The trackpad gesture.
 * @param from The instant the hand leaves for the laptop.
 * @param after The instant the hand is back.
 */
export function trackpadBeat(
  props: trackpadBeat.ITrackpad,
  from: string,
  after: string,
): IWorkBeat {
  const { name, hand, wrist, reach, fingers, count, slide, lift, lower, withdraw } = props;
  const left: string = `${name}Left`;
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    handWay({
      name: from,
      side: hand,
      to: wrist,
      surface: "wrist",
      ...(reach === undefined ? {} : { seconds: reach }),
    }),
  ];
  const keys: IAutoMovieMotionHumanHand.ISequenceKey<string>[] = [];
  for (let i = 1; i <= count; ++i) {
    const down: string = `${name}${i}`;
    phases.push(
      { name: down, length: slide },
      { name: `${down}Up`, length: lift, event: false },
      ...(i === count ? [] : [{ name: `${down}Over`, length: lower, event: false }]),
    );
    keys.push(
      {
        time: down,
        digits: fingers.map(({ digit, from: target }) => ({
          type: "contact",
          digit,
          target,
        })),
      },
      {
        time: `${down}Up`,
        digits: fingers.map(({ digit, to: target }) => ({
          type: "contact",
          digit,
          target,
          hold: false,
        })),
      },
      {
        time: i === count ? left : `${down}Over`,
        digits: fingers.map(({ digit, over: target }) => ({
          type: "contact",
          digit,
          target,
          hold: false,
        })),
      },
    );
  }
  phases.push({ name: left, length: withdraw, fixed: true });
  return {
    phases,
    operations: [
      AutoMovieMotionHumanReach.arm<string>({
        side: hand,
        start: from,
        back: after,
        stages: [
          {
            type: "goal",
            start: `${name}1`,
            end: left,
            goal: {
              effector: { type: "hand", side: hand, surface: "wrist" },
              target: wrist,
              align: "frame",
            },
          },
        ],
      }),
      AutoMovieMotionHumanHand.sequence<string>({
        side: hand,
        keys,
        back: after,
      }),
    ],
  };
}

/** Companion types of {@link trackpadBeat}. */
export namespace trackpadBeat {
  /** A gesture on a trackpad. Slide `k` starts at `<name>k` and is over at `<name>kUp`. */
  export interface ITrackpad {
    readonly type: "trackpad";

    /** The stem of the published instants, unique in the work. */
    readonly name: string;

    readonly hand: AutoMovieHumanSide;

    /** The place of the resting wrist, +Y out of the back of the hand. */
    readonly wrist: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to reach it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * The fingertips and their ways: side by side to scroll, together or apart to
     * zoom.
     *
     * @minItems 1
     */
    readonly fingers: readonly IFinger[];

    /**
     * How many slides.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * Seconds of one slide.
     *
     * @exclusiveMinimum 0
     */
    readonly slide: number;

    /**
     * Seconds the fingertips rise off the pad.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /**
     * Seconds they come down to the next slide.
     *
     * @exclusiveMinimum 0
     */
    readonly lower: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** One fingertip on the pad. Every place has +Y out of the pad. */
  export interface IFinger {
    readonly digit: IAutoMovieMotionHumanHand.DigitSurface;

    /** Where each slide starts. */
    readonly from: IAutoMovieMotionFrameTarget;

    /** Where it ends. */
    readonly to: IAutoMovieMotionFrameTarget;

    /** Where the fingertip passes above the pad on its way back. */
    readonly over: IAutoMovieMotionFrameTarget;
  }
}
