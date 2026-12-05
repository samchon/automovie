import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanCustodyReboundBall } from "./IHumanCustodyReboundBall";

/**
 * The push velocity that bounces a prop once on a level surface at height
 * `floor` and brings it to `hand` `duration` seconds after leaving `point`, the
 * surface returning `restitution` of the vertical speed and none of the
 * horizontal (a frictionless bounce). The horizontal velocity is the
 * horizontal gap over the time. The vertical one is found from the bounce
 * second t₁ ∈ (0, T): leaving with v₀ = (floor − y₀ + ½ g t₁²) / t₁, it lands
 * with v₁ = v₀ − g t₁, leaves with −e v₁ and must stand at the hand's height
 * at T; that height falls from +∞ as t₁ → 0 to the floor as t₁ → T, so the
 * one crossing is found by bisection to machine precision. Undefined when
 * the release point or the hand is not above the surface.
 */
export function prepareHumanCustodyRebound(
  surface: number,
  restitution: number,
  g: number,
  ball?: IHumanCustodyReboundBall,
): (
  point: IAutoMovieVector3,
  hand: IAutoMovieVector3,
  duration: number,
) => IAutoMovieVector3 | undefined {
  // A ball's origin meets the surface when its underside does: the surface
  // raised by the origin's height above the underside.
  const floor: number = surface + (ball?.lift ?? 0);
  return (
    point: IAutoMovieVector3,
    hand: IAutoMovieVector3,
    duration: number,
  ): IAutoMovieVector3 | undefined => {
    const T: number = duration;
    // A surface that returns no speed brings nothing back.
    if (!(point.y > floor) || !(hand.y > floor) || !(restitution > 0))
      return undefined;
    const down: (t: number) => number = prepareDown(floor - point.y, g);
    let low: number = 0;
    let high: number = T;
    for (let i: number = 0; i < 80; i++) {
      const mid: number = (low + high) / 2;
      const up: number = -restitution * (down(mid) - g * mid);
      const rest: number = T - mid;
      if (floor + up * rest - 0.5 * g * rest * rest - hand.y > 0) low = mid;
      else high = mid;
    }
    const bounce: number = (low + high) / 2;
    const leaving: number = down(bounce);
    // The horizontal: the gap over the time for a frictionless bounce. A ball
    // the surface grips loses part of its sliding at the bounce by Coulomb's
    // impulse `min(mu (1 + e) |v_n|, |v_t| k / (1 + k))` (the engine's own
    // bounce, `AutoMovieEnginePhysicalProjectile.continueFlight`, a ball
    // released without spin), so it keeps `1 / (1 + k)` of its horizontal
    // speed when gripped and loses the impulse when it slides; the push is
    // the speed that still covers the gap by `T`.
    const gap: IAutoMovieVector3 = {
      x: hand.x - point.x,
      y: 0,
      z: hand.z - point.z,
    };
    const length: number = Math.hypot(gap.x, gap.z);
    let speed: number = length / T;
    if (ball !== undefined && ball.friction > 0 && length > 0) {
      const impulse: number =
        ball.friction * (1 + restitution) * Math.abs(leaving - g * bounce);
      const gripped: number =
        length / (bounce + (T - bounce) / (1 + ball.gyration));
      speed =
        impulse >= (gripped * ball.gyration) / (1 + ball.gyration)
          ? gripped
          : (length + impulse * (T - bounce)) / T;
    }
    const scale: number = length > 0 ? speed / length : 0;
    return {
      x: gap.x * scale,
      y: leaving,
      z: gap.z * scale,
    };
  };
}

/**
 * The vertical velocity that falls a height, negative down, in `t` seconds.
 */
function prepareDown(height: number, g: number): (t: number) => number {
  return (t: number): number => (height + 0.5 * g * t * t) / t;
}
