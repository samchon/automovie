import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import type { IHumanArmSeedSpace } from "./IHumanArmSeedSpace";
import { readHumanArmSeedSpace } from "./readHumanArmSeedSpace";
import { splitHumanArmCoordinates } from "./splitHumanArmCoordinates";

/*
 * The restarts of a hold instant's inverse kinematics, tried after the caller's
 * own starts (`HumanArmSeedStarts`): TRAC-IK's remedy for a local solver caught
 * in a local minimum, restarting it from configurations spread over the joints'
 * ranges (Beeson and Ames 2015, "TRAC-IK: An open-source library for improved
 * solving of generic inverse kinematics", IEEE-RAS Humanoids, section II),
 * drawn here deterministically as each arm's own Halton sequence over its
 * coordinate box (Halton 1960, Numer. Math. 2:84; each coordinate the radical
 * inverse in its own prime base, a chart pair within its disc by `r = R √u`, `θ
 * = 2π v`). The arms are drawn apart, each on its own primes: at one instant
 * they couple only through their collision with each other, which the optimiser
 * holds, so a restart covers each arm's own space, never their product.
 *
 * The count is the coverage argument at the solver's measured basin: a solve
 * started within a normalised radius `ρ = 0.5` of a solution converged to it in
 * 17 of 18 trials (the tip-of-hat and karate hold instants), so a start lands
 * in a basin with the probability `v` of a 7-dimensional ball of radius 0.5 in
 * the unit box, `π^3.5 / Γ(4.5) · 0.5^7 ≈ 0.0369`, and `N = ⌈ln(1 − 0.95) /
 * ln(1 − v)⌉ = 80` restarts find one with 95 % probability. (Halton's own
 * dispersion bound, `d_N ≤ 2 (D*_N)^(1/7)` of Niederreiter 1992, Theorem 6.6,
 * asks some 10^10 points for that radius, a bound too loose to use.) A solution
 * whose basin is narrower than any restart's reach is the continuation's
 * (`HumanArmSeedContinuation`).
 * Parameter context: The instant's context.
 * Returns: The reader of a restart, each arm's coordinates, at its place from
 * zero, of `HUMAN_ARM_SEED_RESTARTS_RESTARTS` of them.
 */
export function prepareHumanArmSeedRestarts(
  context: Pick<
    HumanArmTrajectoryModel.IContext,
    "rest" | "back" | "free" | "bounds"
  >,
): (restart: number) => number[][] {
  const space: IHumanArmSeedSpace = readHumanArmSeedSpace(context);
  // The arms are drawn apart, each on its own primes: one per coordinate and
  // two for its disc.
  const stride: number = HUMAN_ARM_DIMENSIONS + 2;
  const coordinates: readonly IDrawn[] = context.rest.flatMap(
    (_: number[], a: number): IDrawn[] =>
      Array.from({ length: HUMAN_ARM_DIMENSIONS }, (_d: unknown, d: number) => {
        const low: number = space.low[a * HUMAN_ARM_DIMENSIONS + d]!;
        return {
          low,
          span: space.high[a * HUMAN_ARM_DIMENSIONS + d]! - low,
          radical: prepareRadical(PRIMES[a * stride + d]!),
        };
      }),
  );
  const discs: readonly IDrawnDisc[] = space.discs.map(
    (disc: IHumanArmSeedSpace["discs"][number]): IDrawnDisc => {
      const a: number = Math.floor(disc.x / HUMAN_ARM_DIMENSIONS);
      return {
        disc,
        reach: prepareRadical(PRIMES[a * stride + HUMAN_ARM_DIMENSIONS]!),
        turn: prepareRadical(PRIMES[a * stride + HUMAN_ARM_DIMENSIONS + 1]!),
      };
    },
  );
  return (restart: number): number[][] => {
    const i: number = restart + 1;
    const q: number[] = coordinates.map(
      ({ low, span, radical }: IDrawn): number => low + radical(i) * span,
    );
    for (const { disc, reach, turn } of discs) {
      const r: number = disc.radius * Math.sqrt(reach(i));
      const theta: number = 2 * Math.PI * turn(i);
      q[disc.x] = r * Math.cos(theta);
      q[disc.y] = r * Math.sin(theta);
    }
    return splitHumanArmCoordinates(q);
  };
}

/*
 * A coordinate of the space as the restarts draw it.
 */
interface IDrawn {
  /*
   * Its least value.
   */
  low: number;

  /*
   * Its range.
   */
  span: number;

  /*
   * The radical inverse in its prime.
   */
  radical: (index: number) => number;
}

/*
 * A disc of the space as the restarts draw it.
 */
interface IDrawnDisc {
  /*
   * The disc.
   */
  disc: IHumanArmSeedSpace["discs"][number];

  /*
   * The radical inverse its radius is drawn by.
   */
  reach: (index: number) => number;

  /*
   * The radical inverse its angle is drawn by.
   */
  turn: (index: number) => number;
}

/*
 * The measured basin radius, a share of each coordinate's range.
 */
export const HUMAN_ARM_SEED_RESTARTS_BASIN: number = 0.5;

/*
 * The probability the restarts reach a basin.
 */
export const HUMAN_ARM_SEED_RESTARTS_SUCCESS: number = 0.95;

/*
 * The restarts' count: `⌈ln(1 − SUCCESS) / ln(1 − v)⌉`, `v` the volume of the
 * 7-dimensional ball of radius `BASIN`, `π^3.5 / Γ(4.5) · BASIN^7`.
 */
export const HUMAN_ARM_SEED_RESTARTS_RESTARTS: number = Math.ceil(
  Math.log(1 - HUMAN_ARM_SEED_RESTARTS_SUCCESS) /
    Math.log(
      1 - (Math.PI ** 3.5 / ((105 / 16) * Math.sqrt(Math.PI))) * HUMAN_ARM_SEED_RESTARTS_BASIN ** 7,
    ),
);

/*
 * The first primes: each arm its own, one base per coordinate and two for its
 * disc.
 */
const PRIMES: readonly number[] = [
  2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71,
  73, 79,
];

/*
 * The radical inverse of an index in a base: its digits mirrored about the
 * point.
 */
function prepareRadical(base: number): (index: number) => number {
  return (index: number): number => {
    let out: number = 0;
    let f: number = 1 / base;
    for (let i: number = index; i > 0; i = Math.floor(i / base)) {
      out += f * (i % base);
      f /= base;
    }
    return out;
  };
}
