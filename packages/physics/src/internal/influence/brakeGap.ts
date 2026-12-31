import { upperDiv } from "../clearance/upperDiv";
import { SPARE } from "../free-flight/SPARE";
import type { IRange } from "./IRange";
import type { ISoakGap } from "./ISoakGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound the damping that settles a part of a solid on a surface, per kilogram that it displaces, in 1 / s.
 *
 * What the law reads is `4 z (1 - s) sqrt(s w / h)` with the wet share `s` of the solid, the weight `w` of a kilogram of the fluid
 * and half of the height `h` of a part. Each factor goes one way with its value, so the ends enclose it. That tells the change
 * too, as both states lie between the ends. Over a time the ends lie apart however near both states are, so the change also
 * follows from those of the factors at the same second: `√a` and `√b` differ by at most `√|a - b|` and by `|a - b| / 2 √min(a, b)`.
 *
 * @param span Half of the height of the part.
 * @param settles The share `z` of critical damping.
 * @param weight The weight at the begin in the state that is read, how far it goes from there over the time, and how far it differs
 *   in the other state, metres per second squared.
 * @param share Greatest share borne of this part in the state that is read.
 * @returns The greatest damping in the state that is read and in either state, and the change times the share borne.
 */
export function brakeGap(
  { wet, least, greatest, change: soaks, parts }: ISoakGap,
  { own, any, change: tilt }: ISoakGap.ISpan,
  settles: number,
  { read, strays, change }: { readonly read: number; readonly strays: number; readonly change: number },
  share: number,
): { readonly read: number; readonly greatest: number; readonly loaded: number } {
  const factor: number = 4 * settles;
  const heavy: number = read + strays;
  const light: number = Math.max(0, read * (1 - SPARE) - strays);
  /** Greatest and least damping between the ends of some ranges. */
  const most = (shares: IRange, weighs: number, low: number): number =>
    sizeTimes(factor * (1 - shares.least), Math.sqrt(upperDiv(sizeTimes(shares.greatest, weighs), low)));
  const few = (shares: IRange, weighs: number, high: number): number =>
    (high > 0 && high < Infinity ? factor * (1 - shares.greatest) * Math.sqrt((shares.least * weighs) / high) : 0);
  const [first, last]: readonly [number, number] = [most(wet, heavy, own.least), few(wet, light, own.greatest)];
  const top: number = most({ least, greatest }, heavy + change, any.least) * (1 + SPARE);
  const bottom: number = few({ least, greatest }, Math.max(0, light - change), any.greatest) * (1 - SPARE);
  if (soaks === 0 && change === 0 && tilt === 0) return { read: first, greatest: Math.max(top, first), loaded: 0 };
  const apart: number = (Math.max(0, top - last, first - bottom) + SPARE * top) * (1 + SPARE);
  /** Change of `(1 - s) sqrt(s)`, and of the root of the weight over the height. */
  // For the actual borne fraction p and wet share s, p <= parts.length * s.
  // Thus p / (sqrt(s) + sqrt(s')) <= sqrt(parts.length * p), including
  // the zero contribution of a dry part. This also holds after a rival
  // fluid has taken some of the part.
  const root: number = Math.min(
    sizeTimes(share, rootGap(soaks, least)),
    sizeTimes(Math.sqrt(parts.length * share), soaks),
  );
  const shares: number = root + sizeTimes(share * 1.5 * Math.sqrt(greatest), soaks);
  const slender: number = upperDiv(heavy + change, any.least);
  const pulls: number = rootGap(
    (upperDiv(change, any.least) + sizeTimes(slender, upperDiv(tilt, any.least))) * (1 + SPARE),
    any.greatest > 0 && any.greatest < Infinity ? Math.max(0, light - change) / any.greatest : 0,
  );
  const together: number = sizeTimes(
    factor,
    sizeTimes(shares, Math.sqrt(slender)) + sizeTimes(share * (1 - least) * Math.sqrt(greatest), pulls),
  ) * (1 + 2 * SPARE);
  return { read: first, greatest: Math.max(top, first), loaded: Math.min(sizeTimes(share, apart), together) };
}

/** Bound how far the roots of two numbers differ that differ by `change` themselves and are no less than `least`. */
function rootGap(change: number, least: number): number {
  if (change === 0) return 0;
  return Math.min(Math.sqrt(change), least > 0 ? change / (2 * Math.sqrt(least)) : Infinity) * (1 + SPARE);
}
