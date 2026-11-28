import {
  AutoMovieHumanHandVector as Hand,
  AutoMovieHumanLegVector as Leg,
  AutoMovieHumanSkinStep as Skin,
} from "@automovie/human";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Human's hand and leg vector helpers and its easing curves keep the exact
 * arithmetic of the Engine primitives they now delegate to. Scenarios:
 *
 * 1. 200 made vector pairs give the written sum, difference, scale, dot,
 *    cross product and Euclidean length through both helpers.
 * 2. 12 boundary inputs, the unit ends, their neighbouring doubles and both
 *    infinities among them, give the clamped cubic and quintic blends.
 */
export function test_human_shared_vector_easing(): void {
  for (let i: number = 0; i < 200; i++) {
    const a: AutoMovieVector3Tuple = [i - 101, (i % 17) / 3, (i % 13) - 8];
    const b: AutoMovieVector3Tuple = [(i % 7) / -9, i % 19, (i % 23) / 8];
    const scale: number = (i - 41) / 7;
    const expected: IVectorOperations = {
      plus: [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
      sub: [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      scale: [a[0] * scale, a[1] * scale, a[2] * scale],
      dot: a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      cross: [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ],
      norm: Math.hypot(a[0], a[1], a[2]),
    };
    for (const vector of [Hand, Leg])
      TestValidator.equals(`Cartesian operations for vector pair ${i}`, {
        plus: vector.plus(a, b),
        sub: vector.sub(a, b),
        scale: vector.scale(a, scale),
        dot: vector.dot(a, b),
        cross: vector.cross(a, b),
        norm: vector.norm(a),
      }, expected);
  }

  for (const x of [
    -Infinity, -1, -Number.EPSILON, -0, 0, Number.EPSILON,
    0.25, 0.5, 1 - Number.EPSILON, 1, 1 + Number.EPSILON, Infinity,
  ]) {
    const t: number = Math.min(1, Math.max(0, x));
    const cubic: number = t * t * (3 - 2 * t);
    const quintic: number = t * t * t * (t * (6 * t - 15) + 10);
    TestValidator.equals(`cubic and quintic blend at ${x}`, [
      Hand.smooth(x), Leg.smooth(x), Hand.smoother(x), Leg.fifth(x), Skin.rise(x),
    ], [cubic, cubic, quintic, quintic, quintic]);
  }
}

/*
 * The written results of the Cartesian operations on one vector pair.
 */
interface IVectorOperations {
  plus: AutoMovieVector3Tuple;
  sub: AutoMovieVector3Tuple;
  scale: AutoMovieVector3Tuple;
  dot: number;
  cross: AutoMovieVector3Tuple;
  norm: number;
}
