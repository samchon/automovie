import { AutoMovieGeometryCurve } from "@automovie/geometry";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { prepareLayers } from "../loose-simulation/prepareLayers";

/**
 * Read on how wide a disk a ball lies when it is pressed on a surface.
 *
 * The depth follows from the push. Of an even spring it is its give times the push. In a measured
 * layer the pressure is straight between two rows and the area that it presses is a square of the
 * depth, so the push is one cubic of the depth there. No patch is wider than the layer lets the ball
 * sink in, nor than the ball, and a surface of which nobody knows how it gives way has none.
 *
 * @param radius Metres of the ball.
 * @returns Radius of the patch in metres, for a push in newtons.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: a ball on an elastic foundation.
 */
export function preparePatch(
  { compliance, pressed }: Pick<AutoMoviePhysicsImpact.IResponse, "compliance" | "pressed">,
  radius: number,
): (
  press: number,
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
  let [known, wide]: [number, number] = [0, 0];
  return (press) => {
    if (press === known) return wide;
    known = press;
    const end: number = knots.findIndex(
      ([depth, pressure]) => pressure * areaAt(depth) >= press,
    );
    wide = press > 0
      ? Math.min(radius, Math.sqrt(2 * radius * (end < 0 ? knots[knots.length - 1]![0] : depthIn(end, press))))
      : 0;
    return wide;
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
