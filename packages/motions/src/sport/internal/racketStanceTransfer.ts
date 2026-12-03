import { AutoMovieEngineMotionSampling } from "@automovie/engine";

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
