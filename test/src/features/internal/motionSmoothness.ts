import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Smoothness measures of an effector's path for skill-contrast checks: the
 * integrated squared jerk (the cost minimum-jerk movements minimise, Flash
 * and Hogan 1985) and the number of speed peaks, one per submovement (Hogan
 * and Sternad 2009; Meyer et al. 1988). A novice's reach, throw, strike or
 * step scores higher on both than an elite's.
 *
 * Both sample the path at a fixed step and differentiate by central finite
 * differences, so they read any path a plan gives, such as a wrist's world
 * position over an action's window.
 */
export namespace motionSmoothness {
  /**
   * The integrated squared jerk of a path over a window, metres squared per
   * second to the fifth: `∫ |x'''(t)|² dt`, by the five-point third
   * difference.
   *
   * @param path The effector's position at a second.
   * @param from The window's first second.
   * @param to The window's last second, after `from`.
   * @param step The sampling step, seconds; 1/240 when absent.
   * @returns The cost, 0 for a path at constant velocity.
   */
  export function jerk(
    path: (seconds: number) => IAutoMovieVector3,
    from: number,
    to: number,
    step: number = 1 / 240,
  ): number {
    let cost: number = 0;
    for (let t: number = from + 2 * step; t <= to - 2 * step; t += step) {
      const a: IAutoMovieVector3 = path(t + 2 * step);
      const b: IAutoMovieVector3 = path(t + step);
      const c: IAutoMovieVector3 = path(t - step);
      const d: IAutoMovieVector3 = path(t - 2 * step);
      const third = (k: "x" | "y" | "z"): number =>
        (a[k] - 2 * b[k] + 2 * c[k] - d[k]) / (2 * step * step * step);
      cost += (third("x") ** 2 + third("y") ** 2 + third("z") ** 2) * step;
    }
    return cost;
  }

  /**
   * The number of speed peaks of a path over a window: local maxima of its
   * speed that rise above a share of the greatest speed, so sampling noise and
   * a resting tremor do not count.
   *
   * @param path The effector's position at a second.
   * @param from The window's first second.
   * @param to The window's last second, after `from`.
   * @param floor The share of the greatest speed a peak must exceed; 0.1 when
   *   absent.
   * @param step The sampling step, seconds; 1/240 when absent.
   * @returns The count; 1 for a single minimum-jerk reach.
   */
  export function peaks(
    path: (seconds: number) => IAutoMovieVector3,
    from: number,
    to: number,
    floor: number = 0.1,
    step: number = 1 / 240,
  ): number {
    const speeds: number[] = [];
    for (let t: number = from + step; t <= to - step; t += step) {
      const a: IAutoMovieVector3 = path(t + step);
      const b: IAutoMovieVector3 = path(t - step);
      speeds.push(
        Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / (2 * step),
      );
    }
    const top: number = Math.max(0, ...speeds);
    let count: number = 0;
    for (let i: number = 1; i < speeds.length - 1; ++i)
      if (
        speeds[i]! > floor * top &&
        speeds[i]! > speeds[i - 1]! &&
        speeds[i]! >= speeds[i + 1]!
      )
        ++count;
    return count;
  }
}
