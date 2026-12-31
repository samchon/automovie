import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMetaball,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMetaball } from "../contracts";

import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import type { IMetaballCoverage } from "./IMetaballCoverage";
import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballObjective } from "./IMetaballObjective";
import type { IMetaballSampling } from "./IMetaballSampling";
import type { IMetaballSphere } from "./IMetaballSphere";
import type { IMetaballSurface } from "./IMetaballSurface";
import { METABALL_START_HARDNESS } from "./METABALL_START_HARDNESS";
import { createMetaball } from "./createMetaball";
import { inscribeMetaball } from "./inscribeMetaball";
import { measureMetaballCoverage } from "./measureMetaballCoverage";
import { measureMetaballField } from "./measureMetaballField";
import { refineMetaballField } from "./refineMetaballField";
import { sampleMetaballSurface } from "./sampleMetaballSurface";

/**
 * Describe a surface by the fewest soft balls that reach the tolerance.
 *
 * Start with the largest inscribed ball. While a sample lies further from the
 * field than the tolerance, inscribe another where the field falls short most,
 * and refine it together with the balls it overlaps. Where that gains too
 * little, try the place that protrudes most, whose balls then shrink around the
 * new one.
 *
 * While balls are still being added, hold hardness fixed so an incomplete ball
 * set cannot spike hardness to compensate for a missing lobe and collapse its
 * support radius. Once two or more balls exist under free hardness, test a
 * joint refinement before growing another ball so blended shapes stop as soon
 * as their current ball count suffices.
 *
 * A new ball must lower the cost by more than its own description costs, half
 * the logarithm of the number of samples for each unknown. The cost is minus
 * the logarithm of the likelihood for deviations of one tolerance.
 *
 * Growth refines until a step would gain less than half a unit, which is less
 * than one standard deviation of any unknown. The last field is refined to the
 * end.
 *
 * @reference [Muraki 1991](https://doi.org/10.1145/127719.122743): adding balls of fitted hardness to a blobby model
 * @reference [Schwarz 1978](https://doi.org/10.1214/aos/1176344136): what an unknown costs in units of the likelihood
 */
export function fitMetaballComponent(
  id: string,
  surface: IMetaballSurface,
  policy: IAutoMovieRecoveryMetaball.IPolicy,
  cancelled: () => boolean,

): IAutoMovieRecoveryMetaball.IPart {
  type Balls = readonly IAutoMovieMetaball.IBall[];
  type Fit = IRecoveryLeastSquaresFit<Balls, IMetaballEvaluation, true>;
  const tolerance: number = policy.toleranceMm * METRES_PER_MILLIMETRE;
  const hardness: number | null = policy.hardness ?? null;
  const { probes, skipped }: IMetaballSampling =
    sampleMetaballSurface(surface, tolerance, policy.maxSamples);
  const objective: IMetaballObjective = {
    probes,
    tolerance,
    bound: surface.diameter,
    hardness,
  };
  const geometryObjective: IMetaballObjective = {
    ...objective,
    hardness: hardness ?? METABALL_START_HARDNESS,
  };
  const price: number = ((hardness === null ? 5 : 4) /
    2) *
    AutoMovieGeometryMath.log(probes.length);
  const worthless: number = 0.5;
  let iterations: number = 0;
  let worstIntrusion: number = 0;
  function inscribe(probe: IMetaballSampling["probes"][number]): IMetaballSphere {
    const sphere: IMetaballSphere = inscribeMetaball(surface, probe, tolerance);
    if (sphere.unresolved !== undefined)
      worstIntrusion = Math.max(worstIntrusion, sphere.unresolved);
    return sphere;
  }
  function create(
    index: number,
    { center, size }: IMetaballSphere,
  ): IAutoMovieMetaball.IBall {
    return createMetaball(
      `${id}/${index}`,
      center,
      size,
      hardness ?? METABALL_START_HARDNESS,
    );
  }
  function refine(
    balls: Balls,
    evaluation: IMetaballEvaluation,
    free: readonly number[],
    indifference: number,
    target: IMetaballObjective = objective,
  ): Fit {
    const fit: Fit = refineMetaballField(
      balls,
      evaluation,
      free,
      target,
      surface,
      policy.maxIterations - iterations,
      indifference,
      cancelled,
    );
    iterations += fit.iterations;
    return fit;
  }
  /** Add a ball at the sample furthest on one side, or `null` without any. */
  function grow(
    balls: Balls,
    { distances }: IMetaballEvaluation,
    side: 1 | -1,
  ): Fit | null {
    let place: number = -1;
    let furthest: number = 0;
    for (const [index, { value }] of distances.entries()) {
      if (side * value <= furthest) continue;
      place = index;
      furthest = side * value;
    }
    if (place < 0) return null;
    const added: IAutoMovieMetaball.IBall =
      create(balls.length, inscribe(probes[place]!));
    const next: Balls = [...balls, added];
    const evaluation: IMetaballEvaluation | null = measureMetaballField(
      next,
      geometryObjective,
    );
    if (evaluation === null) return null;
    const free: number[] = [...next.keys()].filter((index: number): boolean => {
      const { center, radius }: IAutoMovieMetaball.IBall = next[index]!;
      return AutoMovieGeometryMath.hypot(
        center[0] - added.center[0],
        center[1] - added.center[1],
        center[2] - added.center[2],
      ) < radius + added.radius;
    });
    return refine(next, evaluation, free, worthless, geometryObjective);
  }
  let largest: IMetaballSphere | null = null;
  for (const probe of probes) {
    // Half the depth bounds the size, so a thin place needs no search.
    if (largest !== null && probe.thickness / 2 <= largest.size) continue;
    const sphere: IMetaballSphere = inscribe(probe);
    if (largest === null || sphere.size > largest.size) largest = sphere;
  }
  if (largest === null) throw new RangeError("No face has a wall behind it.");
  const start: Balls = [create(0, largest)];
  const measured: IMetaballEvaluation | null = measureMetaballField(
    start,
    geometryObjective,
  );
  if (measured === null)
    throw new RangeError("The surface exceeds the range of the field.");
  let fit: Fit = refine(start, measured, [0], worthless, geometryObjective);
  let quality: IMetaballCoverage = measureMetaballCoverage(fit.state, probes);
  function finish(termination: IAutoMovieRecoveryMetaball.Termination): IAutoMovieRecoveryMetaball.IPart {
    return {
      id,
      field: { version: 1, balls: [...fit.state] },
      termination,
      iterations,
      coverage: quality.coverage,
      residual: quality.residual,
      diagnostics: [
        ...(skipped > 0
          ? [`${(100 * skipped).toFixed(1)} % of the area has no wall behind it and was not fitted.`]
          : []),
        ...(worstIntrusion > 0
          ? [`Seed inscription stopped with a surface intrusion of up to ${worstIntrusion / METRES_PER_MILLIMETRE} mm.`]
          : []),
        ...(termination === "tolerance" ? [] : [termination]),
      ],
    };
  }
  let termination: IAutoMovieRecoveryMetaball.Termination = "stagnation";
  let interrupted: boolean = fit.interruption !== null;
  let kept: Balls | null = null;
  while (!interrupted && !quality.complete) {
    if (iterations >= policy.maxIterations) return finish("iteration-limit");
    if (fit.state.length >= policy.maxElements) {
      termination = "element-limit";
      break;
    }
    let grown: boolean = false;
    for (const side of [1, -1] as const) {
      const trial: Fit | null = grow(fit.state, fit.evaluation, side);
      if (trial === null) continue;
      interrupted = trial.interruption !== null;
      grown = fit.evaluation.cost - trial.evaluation.cost > price;
      if (grown) fit = trial;
      if (grown || interrupted) break;
    }
    if (!grown) break;
    quality = measureMetaballCoverage(fit.state, probes);
    if (
      !interrupted &&
      !quality.complete &&
      hardness === null &&
      fit.state.length >= 2 &&
      fit.state.length < policy.maxElements &&
      iterations < policy.maxIterations
    ) {
      let from: Balls = fit.state;
      let at: IMetaballEvaluation = measureMetaballField(from, objective)!;
      // Keep the geometry-only growth test unchanged. At the next joint
      // fit, compare the last free-hardness refinement plus the new
      // ball with the fresh start under the same free objective.
      if (kept !== null) {
        const warm: Balls = [...kept, fit.state.at(-1)!];
        const other: IMetaballEvaluation | null = measureMetaballField(
          warm,
          objective,
        );
        if (other !== null && other.cost < at.cost) {
          from = warm;
          at = other;
        }
      }

      const joint: Fit = refine(
        from,
        at,
        [...from.keys()],
        worthless,
        objective,
      );
      kept = joint.state;

      if (joint.interruption !== null) {
        interrupted = true;
        break;
      }
      const jointQuality: IMetaballCoverage = measureMetaballCoverage(
        joint.state,
        probes,
      );
      if (jointQuality.complete) {
        fit = joint;
        quality = jointQuality;
        break;
      }
    }
  }
  if (interrupted) return finish("cancelled");
  const last: Fit = refine(
    fit.state,
    fit.evaluation,
    [...fit.state.keys()],
    0,
    objective,
  );
  const settled: IMetaballCoverage = measureMetaballCoverage(
    last.state,
    probes,
  );
  // The smallest sum of squares may leave a sample that was within reach.
  if (settled.complete || !quality.complete) {
    fit = last;
    quality = settled;
  }
  if (last.interruption !== null) return finish("cancelled");
  if (quality.complete) return finish("tolerance");
  return finish(
    iterations >= policy.maxIterations ? "iteration-limit" : termination,
  );
}
