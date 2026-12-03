import {
  AutoMovieEngineEnvelope as Envelope,
  AutoMovieEngineSolidVector as Vector,
} from "@automovie/engine";
import {
  AutoMovieHumanLegVector as Leg,
  AutoMovieHumanSkinStep as Skin,
} from "@automovie/human";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Human's shared vector math and skin easing retain their Cartesian and
 * polynomial results.
 *
 * Scenarios:
 *
 * 1. 200 vector pairs give the written sum, difference, scale, dot, cross
 *    product and Euclidean length in the engine operators. The leg's difference
 *    and dot product have the same results.
 * 2. 12 boundary inputs, the unit ends, their neighbouring doubles and both
 *    infinities among them, give the clamped cubic and quintic blends. The skin
 *    ramp puts those same quintic samples on its signed interval.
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
    TestValidator.predicate(
      `Cartesian operations for vector pair ${i}`,
      tupleClose(Vector.add(a, b), expected.plus) &&
        tupleClose(Vector.sub(a, b), expected.sub) &&
        tupleClose(Vector.scale(a, scale), expected.scale) &&
        nclose(Vector.dot(a, b), expected.dot, 0) &&
        tupleClose(Vector.cross(a, b), expected.cross) &&
        nclose(Vector.norm(a), expected.norm, 0) &&
        tupleClose(Leg.sub(a, b), expected.sub) &&
        nclose(Leg.dot(a, b), expected.dot, 0),
    );
  }

  const smooth = Envelope.prepareSmooth();
  const smoother = Envelope.prepareSmoother();
  const ramp = Skin.prepareRamp();
  for (const x of [
    -Infinity,
    -1,
    -Number.EPSILON,
    -0,
    0,
    Number.EPSILON,
    0.25,
    0.5,
    1 - Number.EPSILON,
    1,
    1 + Number.EPSILON,
    Infinity,
  ]) {
    const t: number = Math.min(1, Math.max(0, x));
    const cubic: number = t * t * (3 - 2 * t);
    const quintic: number = t * t * t * (t * (6 * t - 15) + 10);
    TestValidator.predicate(
      `cubic and quintic blend at ${x}`,
      nclose(smooth(x), cubic, 0) &&
        nclose(smoother(x), quintic, 0) &&
        nclose(ramp(2 * x - 1), quintic, 0),
    );
  }
}

/** Each Cartesian component is expected to match its written arithmetic exactly. */
function tupleClose(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean {
  return nclose(a[0], b[0], 0) && nclose(a[1], b[1], 0) && nclose(a[2], b[2], 0);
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
