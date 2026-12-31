import { AutoMovieGeometryCurve } from "@automovie/geometry";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { prepareLayers } from "../loose-simulation/prepareLayers";
import { SPARE } from "./SPARE";

/**
 * Read on how wide a disk a ball lies when it is pressed on a surface.
 *
 * The depth follows from the push. Of an even spring it is its give times the push. In a measured
 * layer the pressure is straight between two rows and the area that it presses is a square of the
 * depth, so the push is one cubic of the depth there. No patch is wider than the layer lets the ball
 * sink in, nor than the ball, and a surface of which nobody knows how it gives way has none.
 *
 * @param radius Metres of the ball.
 * @returns Radius of the patch in metres, for a push in newtons. Pass a side to enclose a measured radius.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: a ball on an elastic foundation.
 */
export function preparePatch(
  { compliance, pressed }: Pick<AutoMoviePhysicsImpact.IResponse, "compliance" | "pressed">,
  radius: number,
): (
  press: number,
  side?: "lower" | "upper",
) => number {
  if (!pressed)
    return (press) => (compliance === null ? 0 : Math.sqrt(2 * radius * Math.max(0, press) * compliance));
  /** Depth and pressure at the ends of the straight parts, up to the depth at which the patch is as wide as the ball. */
  const knots: (readonly [depth: number, pressure: number])[] = [[0, 0]];
  const { pressures, reach } = prepareLayers([{ side: 0, pressed }]);
  for (const pressure of pressures)
    for (const last of [false, true]) {
      const [near, before] = knots[knots.length - 1]!;
      const [far] = reach(pressure, last);
      if (near < radius / 2)
        knots.push(
          far > radius / 2
            ? [radius / 2, before + ((pressure - before) * (radius / 2 - near)) / (far - near)]
            : [far, pressure],
        );
    }
  /** Square metres of an even pressure that carries as much as the ball does at a depth. */
  const areaAt = (depth: number): number => (Math.PI *
    depth *
    (3 * radius -
    depth)) /
    3;
  // An even floor pushes back alike in every step, so the last answer mostly stands.
  const cap = knots[knots.length - 1]![0];
  let known = 0, depth = 0, wide = 0;
  return (press, side) => {
    if (press <= 0) return 0;
    if (press !== known) {
      known = press;
      const end: number = knots.findIndex(
        ([at, pressure]) => pressure * areaAt(at) >= press,
      );
      depth = end < 0 ? cap : depthIn(end, press);
      wide = Math.min(radius, Math.sqrt(2 * radius * depth));
    }
    if (!side) return wide;
    // Test the forward law independently of the accuracy of the inverse. At a vertical
    // segment take the larger pressure for a lower depth bound and the smaller for an upper.
    const lower = side === "lower";
    const at = depth + (lower ? -1 : 1) * (8 * SPARE * cap);
    const fallback = lower ? 0 : radius;
    if (at <= 0 || at >= cap) return fallback;
    const end = knots.findIndex(([d]) => lower ? d > at : d >= at);
    if (end <= 0) return fallback;
    const [[a, p], [b, q]] = [knots[end - 1]!, knots[end]!];
    // Nonnegative interpolation weights avoid cancellation near either end.
    const weighted = (b - at) * p + (at - a) * q;
    const pressure = weighted / (b - a);
    const area = areaAt(at);
    const load = pressure * area;
    // A relative rounding margin needs normal products. The physical cap still
    // bounds every patch if a product underflows or overflows.
    if (weighted < MIN_NORMAL || pressure < MIN_NORMAL || area < MIN_NORMAL ||
        load < MIN_NORMAL || load === Infinity || 2 * radius * at < MIN_NORMAL) return fallback;
    if (lower ? load * (1 + 4 * SPARE) <= press : load * (1 - 4 * SPARE) >= press)
      return Math.sqrt(2 * radius * at) * (lower ? 1 - SPARE : 1 + SPARE);
    return fallback;
  };

  /** Metres at which the push gets to `press` in the straight part that ends at a knot. */
  function depthIn(end: number, press: number): number {
    const [[near, before], [far, after]] = [knots[end - 1]!, knots[end]!];
    const middle: number = (Math.PI *
      (3 * radius * (near +
      far) -
      2 * near * far)) /
      6;
    const [share] = AutoMovieGeometryCurve.rootsCubicBernstein64([
      before * areaAt(near) - press,
      (2 * before * middle + after * areaAt(near)) / 3 - press,
      (before * areaAt(far) + 2 * after * middle) / 3 - press,
      after * areaAt(far) - press,
    ]);
    return near + (share ?? 1) * (far - near);
  }
}

/** Smallest positive normal binary64 number. */
const MIN_NORMAL: number = 2.2250738585072014e-308;
