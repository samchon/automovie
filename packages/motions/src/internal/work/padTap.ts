import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/**
 * Touch a display once with the thumb of the hand that holds it.
 *
 * The pad is down at `down`, lets go one `dwell` later and hovers at `lifted`, the instant
 * of the phase that follows these.
 *
 * @param instants The names of the clock.
 * @param tap The place and the seconds; nothing is touched when absent.
 * @returns The phases of the touch and the keys of the thumb.
 */
export function padTap(
  instants: padTap.IInstants,
  tap: padTap.ITap | undefined,
): padTap.ITouch {
  if (tap === undefined) return { phases: [], keys: [] };
  const { stem, down, lifted } = instants;
  const released: string = `${stem}Released`;
  const pad = { type: "contact", digit: "thumbPad", target: tap.key } as const;
  return {
    phases: [
      { name: down, length: tap.dwell, fixed: true },
      { name: released, length: tap.lift, fixed: true, event: false },
    ],
    keys: [
      { time: down, digits: [pad], stop: true },
      { time: released, digits: [{ ...pad, hold: false }], stop: true },
      { time: lifted, digits: [{ ...pad, target: tap.hover, hold: false }] },
    ],
  };
}

/** Companion types of {@link padTap}. */
export namespace padTap {
  export interface IInstants {
    /** The stem of the instant the pad lets go at. */
    readonly stem: string;

    readonly down: string;
    readonly lifted: string;
  }

  /** The pad of the thumb of the holding hand on the display. */
  export interface ITap {
    /** The place on the display, +Y out of the glass. */
    readonly key: IAutoMovieMotionFrameTarget;

    /** The same over the glass. */
    readonly hover: IAutoMovieMotionFrameTarget;

    /**
     * Seconds the pad stays down.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;

    /**
     * Seconds it takes to rise.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;
  }

  export interface ITouch {
    readonly phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    readonly keys: readonly IAutoMovieMotionHumanHand.ISequenceKey<string>[];
  }
}
