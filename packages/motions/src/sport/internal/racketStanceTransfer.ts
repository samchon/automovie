import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * Prepare a racket stance's weight transfer between two feet over a window: the
 * first foot swings over 17% to 43% of it and the second over 57% to 83%, so
 * both feet stand between the swings, and the pelvis shifts `SUPPORT_SHARE` of
 * the way toward the first foot's offset before its swing, on toward the
 * second's between the swings, and settles after the second, each shift on a
 * minimum-jerk ratio (provisional ratios).
 * Parameter start: The window's start, seconds.
 * Parameter end: The window's end, seconds.
 * Parameter first: The first bearing foot's lateral offset from the pelvis, metres.
 * Parameter second: The second's, metres.
 * Returns: The two swing windows and the reader of the pelvis's lateral offset
 * at a second.
 */
export function prepareRacketStanceTransfer(
  start: number,
  end: number,
  first: number,
  second: number,
): racketStanceTransfer.ITransfer {
  const span: number = end - start;
  const ratios: readonly [
    racketStanceTransfer.Window,
    racketStanceTransfer.Window,
  ] = racketStanceTransfer.SWING_RATIOS;
  const swings: readonly [
    racketStanceTransfer.Window,
    racketStanceTransfer.Window,
  ] = [
    {
      start: start + ratios[0].start * span,
      end: start + ratios[0].end * span,
    },
    {
      start: start + ratios[1].start * span,
      end: start + ratios[1].end * span,
    },
  ];
  const towardFirst: (t: number) => number = racketStanceTransfer.prepareEase({
    start,
    end: swings[0].start,
  });
  const towardSecond: (t: number) => number = racketStanceTransfer.prepareEase({
    start: swings[0].end,
    end: swings[1].start,
  });
  const settle: (t: number) => number = racketStanceTransfer.prepareEase({
    start: swings[1].end,
    end,
  });
  return {
    swings,
    offset: (t: number): number => {
      const toward: number = towardFirst(t);
      const onward: number = towardSecond(t);
      const settled: number = settle(t);
      return (
        racketStanceTransfer.SUPPORT_SHARE *
        (first * (toward - onward) + second * (onward - settled))
      );
    },
  };
}

/*
 * The transfer's windows, ratios and easing.
 */
export namespace racketStanceTransfer {
  /*
   * Absolute action-local interval of a phase, seconds: its start in, its end
   * out.
   */
  export type Window = { readonly start: number; readonly end: number };

  /*
   * A prepared pair of foot swings and the lateral pelvis movement with them.
   */
  export interface ITransfer {
    /*
     * The first and second foot's separate swing windows.
     */
    swings: readonly [Window, Window];

    /*
     * World metres along the local left axis from the entry pelvis, at a
     * second.
     */
    offset(t: number): number;
  }

  /*
   * Ratios of a stance entry or recovery at which each foot leaves and lands.
   */
  export const SWING_RATIOS: readonly [Window, Window] = [
    { start: 0.17, end: 0.43 },
    { start: 0.57, end: 0.83 },
  ];

  /*
   * The portion of the horizontal distance to the bearing ankle the authored
   * pelvis shift covers.
   */
  export const SUPPORT_SHARE: number = 0.65;

  /*
   * Prepare the clamped linear ratio of a positive-length window.
   * Parameter window: The window.
   * Returns: The ratio, in [0, 1], at a second.
   */
  export function prepareRatio({ start, end }: Window): (t: number) => number {
    const length: number = end - start;
    return (t: number): number =>
      Math.min(1, Math.max(0, (t - start) / length));
  }

  /*
   * Prepare a zero-velocity turnaround at both ends of a window: the
   * minimum-jerk share of its clamped ratio.
   * Parameter window: The window.
   * Returns: The share, in [0, 1], at a second.
   */
  export function prepareEase(window: Window): (t: number) => number {
    const ratio: (t: number) => number = prepareRatio(window);
    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => share(ratio(t));
  }
}
