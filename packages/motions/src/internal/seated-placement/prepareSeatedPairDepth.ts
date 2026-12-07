import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { prepareExcess as autoMovieMotionHumanAuditTangleModelPrepareExcess } from "../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareExcess";
import { prepareMotionHumanAuditDepths } from "../collider-audit/prepareMotionHumanAuditDepths";

/**
 * Measure one pair of seated-body segments beyond their built-in overlap. Use
 * the same directed hull and axis probes in both directions as the
 * displayed-body collision reading.
 */
export function prepareSeatedPairDepth(
  body: IAutoMovieMotionHumanBody,
  first: AutoMovieHumanoidBone,
  second: AutoMovieHumanoidBone,
): (placed: readonly IAutoMovieMotionHumanColliders.IPlaced[]) => number {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const a: number = model.parts.findIndex(
    (p: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
      p.bone === first,
  );
  const b: number = model.parts.findIndex(
    (p: IAutoMovieMotionHumanAuditTangleModel.IPart): boolean =>
      p.bone === second,
  );
  if (a < 0 || b < 0) return (): number => 0;
  const excessAB: ReturnType<
    typeof autoMovieMotionHumanAuditTangleModelPrepareExcess
  > = autoMovieMotionHumanAuditTangleModelPrepareExcess(model, a, b);
  const excessBA: ReturnType<
    typeof autoMovieMotionHumanAuditTangleModelPrepareExcess
  > = autoMovieMotionHumanAuditTangleModelPrepareExcess(model, b, a);
  const inA: ReturnType<typeof prepareMotionHumanAuditDepths> =
    prepareMotionHumanAuditDepths(model.parts[a]!.shapes);
  const inB: ReturnType<typeof prepareMotionHumanAuditDepths> =
    prepareMotionHumanAuditDepths(model.parts[b]!.shapes);
  return (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): number =>
    Math.max(
      excessAB(placed[a]!, inB(placed[b]!)),
      excessBA(placed[b]!, inA(placed[a]!)),
    );
}
