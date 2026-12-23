import type { IMotionFeatureCase } from "../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../executable/cases/feature/IMotionFeaturePromise";

/**
 * Promise that a stated time passes between two instants, to a microsecond, since
 * instants are sums of binary fractions.
 *
 * @param from The first instant.
 * @param to The second instant.
 * @param seconds The time between them.
 * @returns The promise.
 */
export function lasts(
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
  seconds: number,
): IMotionFeaturePromise {
  return { type: "last", from, to, minimum: seconds - 1e-6, maximum: seconds + 1e-6 };
}
