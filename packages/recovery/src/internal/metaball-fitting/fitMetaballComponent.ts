import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryMetaball as Artifact,
  IAutoMovieMetaball,
  AutoMovieVector3Tuple as Point,
} from "@automovie/interface";

import type { IMetaballEvaluation } from "./IMetaballEvaluation";
import type { IMetaballProbe } from "./IMetaballProbe";
import type { IMetaballSampling } from "./IMetaballSampling";
import type { IMetaballSurface } from "./IMetaballSurface";
import { metaballResiduals } from "./metaballResiduals";
import { sampleMetaballSurface } from "./sampleMetaballSurface";
import { stepMetaballFit } from "./stepMetaballFit";

/**
 * Grow a positive field progressively (Muraki, 1991, Blobby Model Fitting).
 * New interior seeds address zero derivatives outside compact supports.
 * Keep every accepted iterate strictly downhill in the same Cauchy loss.
 */
export function fitMetaballComponent(
  id: string,
  surface: IMetaballSurface,
  policy: Artifact.IPolicy,
  cancelled: () => boolean,
): Artifact.IPart {
  const tolerance: number = policy.toleranceMm / 1000;
  const { probes: samples, skipped }: IMetaballSampling = sampleMetaballSurface(
    surface,
    tolerance,
    policy.maxSamples,
  );
  const field: IAutoMovieMetaball = { version: 1, balls: [] };
  const minRadius: number = Number.EPSILON * surface.diameter;
  const maxRadius: number = Math.SQRT2 * surface.diameter;
  function seed(center: Point): IAutoMovieMetaball.IBall | null {
    if (!surface.inside(center)) return null;
    const radius: number = Math.SQRT2 * surface.distance(center);
    return radius > minRadius
      ? {
          id: id + "/" + field.balls.length,
          center,
          radius,
          strength: 8,
        }
      : null;
  }
  function inward(probe: IMetaballProbe, fraction: number): Point {
    return V.sub(
      probe.centroid,
      V.scale(probe.normal, probe.thickness * fraction),
    );
  }
  let first: IAutoMovieMetaball.IBall | null = seed(surface.center);
  for (let i: number = 0; first === null && i < samples.length; ++i)
    first = seed(inward(samples[i]!, 0.5));
  if (first === null) throw new RangeError("No verified interior seed.");
  field.balls.push(first);
  function objective(values: number[]): number {
    let total: number = 0;
    for (let i: number = 0; i < samples.length; ++i) {
      const w: number = samples[i]!.weight;
      const b: number = 6 * i;
      const x0: number = values[b]!;
      const x1: number = values[b + 1]!;
      const x2: number = values[b + 2]!;
      const x3: number = values[b + 3]!;
      const x4: number = values[b + 4]!;
      const x5: number = values[b + 5]!;
      total += w * Math.log1p(x0 * x0);
      total += w * Math.log1p(x1 * x1);
      total += w * Math.log1p(x2 * x2);
      total += w * Math.log1p(x3 * x3);
      total += w * Math.log1p(x4 * x4);
      total += w * Math.log1p(x5 * x5);
    }
    return total;
  }
  let evaluation: IMetaballEvaluation = metaballResiduals(field, samples);
  let loss: number = objective(evaluation.values);
  function accept(
    index: number,
    ball: IAutoMovieMetaball.IBall | null,
  ): boolean {
    if (ball === null || !(ball.radius > minRadius &&
      ball.radius <= maxRadius))
      return false;
    const balls: IAutoMovieMetaball.IBall[] = field.balls.slice();
    balls[index] = ball;
    const trial: IMetaballEvaluation = metaballResiduals(
      { version: 1, balls },
      samples,
    );
    const score: number = objective(trial.values);
    if (!(score < loss)) return false;
    evaluation = trial;
    summarize();
    failedInsertion = false;
    loss = score;
    field.balls = balls;
    return true;
  }
  // Failed insertions depend only on the accepted field and fixed probes.
  // Changing the damping affects the step, never these four seed candidates.
  let failedInsertion: boolean = false;
  let iterations: number = 0;
  // Damping retries change the step, never the accepted probe residuals.
  let missing: number = 0;
  let worst: number = -1;
  let deficit: number = 0;
  let coverage: number = 0;
  let rms: number = 0;
  function summarize(): void {
    const residuals: number[] = evaluation.values;
    missing = 0;
    let sum: number = 0;
    worst = -1;
    deficit = 0;
    for (let i: number = 0; i < samples.length; ++i) {
      const weight: number = samples[i]!.weight;
      const value: number = residuals[6 * i]!;
      sum += weight * value * value;
      const inside: number = residuals[6 * i + 1]!;
      if (inside < 0 || residuals[6 * i + 2]! > 0) missing += weight;
      if (inside < deficit) {
        worst = i;
        deficit = inside;
      }
    }
    coverage = Math.max(0, 1 - missing);
    rms = Math.sqrt(sum);
  }
  summarize();
  function finish(termination: Artifact.Termination): Artifact.IPart {
    return {
      id,
      field,
      termination,
      iterations,
      coverage,
      residual: rms,
      diagnostics: [
        ...(skipped > 0
          ? [`${(100 * skipped).toFixed(1)} % of the area has no wall behind it and was not fitted.`]
          : []),
        ...(termination === "tolerance" ? [] : [termination]),
      ],
    };
  }
  // A decade of damping per rejected sweep keeps even rank-deficient
  // updates bounded. After four attempts grow the field or stop.
  let rejected: number = 0;
  let damping: number = 0.001;
  let index: number = 0;
  for (;;) {
    if (cancelled()) return finish("cancelled");
    if (missing === 0) return finish("tolerance");
    if (iterations >= policy.maxIterations) return finish("iteration-limit");
    ++iterations;
    const count: number = field.balls.length;
    // Insert immediately where no support reaches the inward probe.
    if (!failedInsertion && (deficit === -1 || rejected >= 4 * count) &&
        worst >= 0 && count < policy.maxElements) {
      const probe: IMetaballProbe = samples[worst]!;
      let inserted: boolean = false;
      // Bisect the interior chord up to three times near the missing wall.
      for (const fraction of [0.5, 0.25, 0.125, 0.0625])
        if (accept(count, seed(inward(probe, fraction)))) {
          inserted = true;
          break;
        }
      if (inserted) {
        index = count;
        rejected = 0;
        damping = 0.001;
        continue;
      }
      failedInsertion = true;
    }
    if (rejected >= 4 * count)
      return finish(count >= policy.maxElements ? "element-limit" : "stagnation");
    const current: IAutoMovieMetaball.IBall = field.balls[index]!;
    const step: IAutoMovieMetaball.IBall | null =
      stepMetaballFit(current, samples, evaluation, damping);
    // An unchanged trial cannot reduce the loss. Still advance the damping,
    // iteration count and cancellation checks exactly as for a rejected step.
    if (step && (step.radius !== current.radius ||
        step.center[0] !== current.center[0] || step.center[1] !== current.center[1] ||
        step.center[2] !== current.center[2]) &&
        surface.inside(step.center) && surface.distance(step.center) > minRadius &&
        accept(index, step)) {
      rejected = 0;
      damping = Math.max(Number.EPSILON, damping / 10);
    } else if (++rejected % count === 0) damping *= 10;
    index = (index + 1) % count;
  }
}
