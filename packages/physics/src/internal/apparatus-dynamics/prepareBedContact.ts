import {
  AutoMovieGeometryEllipticFunctions as Elliptic,
  AutoMovieGeometryGravity as Gravity,
} from "@automovie/geometry";

import type { IBedContact } from "./IBedContact";
import type { IBedSpringLoad } from "./IBedSpringLoad";
import { incompleteFirstKind } from "./incompleteFirstKind";

/**
 * Prepare the exact motion of a mass that crosses a stiffening bed's rest level
 * at a given speed.
 *
 * Energy gives the squared speed at depth `x` as the quartic
 * `v² + 2 g x - (K1 x² + K3 x⁴ / 2) / m`. It is concave, so it has two real
 * roots, the greatest depth `a > 0` and `b <= 0`, and one pair of complex
 * roots. The bilinear map that takes `a` to 1 and `b` to -1 turns the motion
 * into `cn` of a uniform argument. The terms below stay finite as `K3` goes to
 * zero, where `cn` becomes the cosine of the linear spring.
 *
 * The motion is symmetric about the deepest instant. A way up that ends faster
 * than the way down began is the contact of its own outgoing speed.
 *
 * @param load The mass and the bed's spring.
 * @param speed Metres per second at the rest level, not negative.
 */
export function prepareBedContact(
  { mass, linear, cubic }: IBedSpringLoad,
  speed: number,
): IBedContact {
  const gravity: number = Gravity.STANDARD;
  const square: number = linear / mass;
  const fourth: number = cubic / (2 * mass);
  // Without the quartic term the roots lie outside those with it. Newton's
  // method on the concave quartic then closes on each root from outside.
  const swing: number = gravity +
    Math.hypot(gravity, speed * Math.sqrt(square));
  function root(outer: number): number {
    let x: number = outer;
    for (;;) {
      const energy: number = speed * speed +
        x * (2 * gravity -
        x * (square +
        fourth * x * x));
      const next: number = x -
        energy / (2 *
        (gravity -
        x * (square +
        2 * fourth * x * x)));
      if (Math.abs(next) >= Math.abs(x)) return x;
      x = next;
    }
  }
  const a: number = root(swing / square);
  const b: number = speed === 0 ? 0 : root((-speed * speed) / swing);

  // The distances from each real root to the complex pair, scaled by the root
  // of the leading coefficient. Their difference is formed without cancellation.
  const deep: number = Math.sqrt(
    square + fourth * (a * (3 * a + 2 * b) + b * b),
  );
  const high: number = Math.sqrt(
    square + fourth * (b * (3 * b + 2 * a) + a * a),
  );
  const span: number = a - b;
  const spread: number = (2 * fourth * span * (a + b)) / (deep + high);
  const m: number = (fourth * span * span -
    spread * spread) /
    (4 *
    deep *
    high);
  const jacobi = Elliptic.prepareJacobi(m);
  const frequency: number = Math.sqrt(deep * high);
  const touch: number = 2 *
    Math.atan2(Math.sqrt(a * high), Math.sqrt(-b * deep));
  return {
    depth: a,
    duration: incompleteFirstKind(touch, m) / frequency,
    at(second) {
      const { sn, cn, dn } = jacobi(frequency * second);
      const near: number = high * (1 + cn);
      const far: number = deep * (1 - cn);
      const whole: number = near + far;
      return {
        depth: (a * near + b * far) / whole,
        speed: (-2 * span * deep * high * frequency * sn * dn) / (whole * whole),
      };
    },
  };
}
