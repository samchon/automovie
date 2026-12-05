import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionPlantedSpring,
} from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import type { IPoleVaultBendChain } from "./IPoleVaultBendChain";
import type { IPoleVaultBend } from "./IPoleVaultBend";

/**
 * A vaulting pole's bend through a swing, as its hinged chain shows it.
 *
 *   The pole between the planted tip and the top hand is the pinned elastica
 *   whose chord is the swing's (`pinnedElastica`; Timoshenko and Gere 1961,
 *   §2.7), the shape Linthorne 2000's force law is drawn from (Hubbard
 *   1980's elastica without an end moment); above the hand the pole runs
 *   straight on. The elastica's parameter is solved once at each of the
 *   swing's integrated instants and read between them linearly.
 *
 *   The chain's links (the vaulting pole's hinges, `createVaultingPole`)
 *   take the discrete elastic rod's reading of a smooth curve (Bergou,
 *   Wardetzky, Robinson, Audoly and Grinspun 2008, "Discrete Elastic Rods",
 *   SIGGRAPH, §4.1): each hinge turns by the curve's integrated curvature
 *   over its dual domain, from the middle of the link below it to the middle
 *   of the link above, so each link lies along the curve's tangent at its
 *   middle.
 *
 * @param swing The swing.
 * @param affordances The pole's affordances, its hinges among them, in the
 *   pole's own frame with its plant end at the origin and its length along
 *   `+Y`.
 * @returns The bend's reader.
 */
export function poleVaultBend(
  swing: AutoMovieEngineMotionPlantedSpring.ISwing,
  affordances: readonly IAutoMovieAffordance[],
): IPoleVaultBend {
  const length: number = swing.length;
  const hinges: readonly IAutoMovieAffordance[] = affordances
    .filter((a: IAutoMovieAffordance): boolean => a.kind === "hinge")
    .sort(
      (a: IAutoMovieAffordance, b: IAutoMovieAffordance): number =>
        a.frame.translation.y - b.frame.translation.y,
    );

  // Each link's ends along the pole from the tip: the hinges' places, the
  // topmost link running on to the top hand and past it.
  const ends: readonly number[] = [
    0,
    ...hinges.map((h: IAutoMovieAffordance): number => h.frame.translation.y),
  ];
  const middles: readonly number[] = ends.map(
    (lower: number, j: number): number =>
      j + 1 < ends.length
        ? (lower + ends[j + 1]!) / 2
        : lower + (lower - ends[j - 1]!) / 2,
  );
  const parameterOf: (ratio: number) => number =
    AutoMovieEngineMath.preparePinnedElasticaParameter();
  const parameters: readonly number[] = swing.samples.map(
    (sample: AutoMovieEngineMotionPlantedSpring.ISample): number =>
      parameterOf(
        Math.min(
          1,
          Math.hypot(sample.position.forward, sample.position.up) / length,
        ),
      ),
  );
  function parameter(t: number): number {
    if (t >= swing.end) return parameters.at(-1)!;
    const k: number = Math.min(
      parameters.length - 2,
      Math.floor(Math.max(0, t) / AutoMovieEngineMotionPlantedSpring.STEP),
    );
    if (k < 0) return parameters[0]!;
    const from: number = swing.samples[k]!.time;
    const to: number = swing.samples[k + 1]!.time;
    const u: number = Math.max(0, (t - from) / (to - from));
    return parameters[k]! + (parameters[k + 1]! - parameters[k]!) * u;
  }
  // Each link's fraction of the pole's length at its middle, and the runs of
  // the links the chain keeps: those that run past their lower end.
  const fractions: readonly number[] = middles.map((middle: number): number =>
    Math.min(1, middle / length),
  );
  const runs: number[] = [];
  for (let j: number = 0; j < ends.length; j++) {
    const run: number =
      Math.min(length, j + 1 < ends.length ? ends[j + 1]! : length) - ends[j]!;
    if (run <= 0) break;
    runs.push(run);
  }
  // A link's direction from the elastica's chord, toward the bow, at a
  // parameter.
  function prepareDirection(m: number): (j: number) => number {
    const slope: (ratio: number) => number =
      AutoMovieEngineMath.preparePinnedElasticaSlope(m);
    return (j: number): number => slope(fractions[j]!);
  }
  return {
    hinges: hinges.map((h: IAutoMovieAffordance): string => h.id),
    turn: (k: number, t: number): number => {
      const direction: (j: number) => number = prepareDirection(parameter(t));
      return ((direction(k) - direction(k + 1)) * 180) / Math.PI;
    },
    chain: (t: number): IPoleVaultBendChain => {
      const direction: (j: number) => number = prepareDirection(parameter(t));
      let along: number = 0;
      let across: number = 0;
      let grip: number = 0;
      for (let j: number = 0; j < runs.length; j++) {
        const angle: number = direction(j);
        along += runs[j]! * Math.cos(angle);
        across += runs[j]! * Math.sin(angle);
        grip = angle;
      }
      const chord: number = Math.hypot(along, across);
      return { chord, top: grip - Math.atan2(across, along) };
    },
  };
}
