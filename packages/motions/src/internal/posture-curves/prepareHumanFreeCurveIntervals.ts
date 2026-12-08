import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitCorrection } from "./IHumanFreeCurveFitCorrection";
import type { IHumanFreeCurveIntervalsKnot } from "./IHumanFreeCurveIntervalsKnot";
import type { IHumanFreeCurveIntervalsScope } from "./IHumanFreeCurveIntervalsScope";
import type { IPrepareHumanAdaptiveKnotsPoint } from "./IPrepareHumanAdaptiveKnotsPoint";
import type { IPrepareHumanAdaptiveKnotsSeededKnots } from "./IPrepareHumanAdaptiveKnotsSeededKnots";
import type { PrepareHumanFreeCurveIntervalsSeed as Seed } from "./PrepareHumanFreeCurveIntervalsSeed";
import type { PrepareHumanFreeCurveIntervalsSeeds as Seeds } from "./PrepareHumanFreeCurveIntervalsSeeds";
import { prepareHumanFreeCurveIntervalsExcludesFootTurn as excludesFootTurn } from "./prepareHumanFreeCurveIntervalsExcludesFootTurn";
import { prepareHumanFreeCurveIntervalsSeedAt as seedAt } from "./prepareHumanFreeCurveIntervalsSeedAt";
import { prepareHumanSeededKnots } from "./prepareHumanSeededKnots";

/**
 * The knots of a free-leg curve (`prepareHumanFreeCurve`) from its origin
 * toward one end, solved when the curve is prepared: placed by AutoKnots
 * (Vitenti et al. 2024, arXiv:2412.13423; `prepareHumanSeededKnots`)
 * on the legs' swivels, to the solver's own angular resolution
 * (`AutoMovieEngineRomTolerance`, degrees), each knot's solve seeded from the knot before it
 * toward the origin. A sub-interval converges only where the paper's criteria
 * hold and its midpoint's actual target, fitted from the sub-interval's knot
 * nearer the origin, meets the original branch, swivel and rotation gates
 * (`IHumanFreeCurveFitFits.correct`): the midpoint is the interval's interior
 * probe, since an end alone can match its start across an interior that leaves
 * the start's basin (a movement that returns). Where a knot's fit fails its
 * gates the chain stops at the knot before it, so the phases past its last knot
 * have no continuation and are fitted cold.
 * Parameter curve: The curve's authoring and correction.
 * Returns: The reader, at the directed interval and the knot at its start, of
 * the knots after the start toward the end, in that order.
 */
export function prepareHumanFreeCurveIntervals({
  at,
  correct,
}: Pick<IHumanFreeCurveIntervalsScope, "at" | "correct">): (
  scope: Omit<IHumanFreeCurveIntervalsScope, "at" | "correct">,
) => IHumanFreeCurveIntervalsKnot[] {
  return (
    scope: Omit<IHumanFreeCurveIntervalsScope, "at" | "correct">,
  ): IHumanFreeCurveIntervalsKnot[] => {
    const { origin }: typeof scope = scope;
    const span: number = Math.abs(scope.end - scope.start);
    if (span === 0) return [];
    const sign: number = scope.end > scope.start ? 1 : -1;
  // The limbs in the order the origin's fit wrote their seeds.
    const limbs: readonly ((seeds: Seeds) => Seed)[] = Object.keys(origin.seeds)
    .map(seedAt)
    .filter((seedOf: (seeds: Seeds) => Seed): boolean => {
      const seed: Seed = seedOf(origin.seeds);
      return seed !== null && seed !== undefined;
    });

  // Each leg's swivel, unwrapped against the knot the solve continues.
    function swivels(
    anchor: IHumanFreeCurveFitAnchor,
    near: readonly number[] | undefined,
  ): number[] {
      return limbs.map((seedOf: (seeds: Seeds) => Seed, c: number): number => {
        const swivel: number = seedOf(anchor.seeds)!.swivel;
        if (near === undefined) return swivel;
        const turn: number = swivel - near[c]!;
        return near[c]! + turn - 360 * Math.round(turn / 360);
      });
    }
    const knots: IPrepareHumanAdaptiveKnotsSeededKnots<
    IHumanFreeCurveFitAnchor | undefined
  > = prepareHumanSeededKnots<IHumanFreeCurveFitAnchor | undefined>({
    start: 0,
    end: span,
    evaluate: (
      u: number,
      near:
        | IPrepareHumanAdaptiveKnotsPoint<
            IHumanFreeCurveFitAnchor | undefined
          >
        | undefined,
    ): IPrepareHumanAdaptiveKnotsPoint<
      IHumanFreeCurveFitAnchor | undefined
    > => {
      if (near === undefined)
        return { values: swivels(origin, undefined), payload: origin };
      const prior: IHumanFreeCurveFitAnchor | undefined = near.payload;
      if (prior === undefined)
        return { values: near.values, payload: undefined };
      const ratio: number = scope.start + sign * u;
      const raw: IAutoMovieMotionHumanPosture = at(ratio);
      if (excludesFootTurn(raw, prior))
        return { values: near.values, payload: undefined };
      const corrected: IHumanFreeCurveFitCorrection = correct(
        ratio,
        prior,
        raw,
      );
      return corrected.kind === "accepted"
        ? {
            values: swivels(corrected.anchor, near.values),
            payload: corrected.anchor,
          }
        : { values: near.values, payload: undefined };
    },
    // A sub-interval past the chain's end continues nothing, so only the
    // one the chain ends in is halved toward where its fit fails.
    accept: (
      middle: IPrepareHumanAdaptiveKnotsPoint<
        IHumanFreeCurveFitAnchor | undefined
      >,
      left: IPrepareHumanAdaptiveKnotsPoint<
        IHumanFreeCurveFitAnchor | undefined
      >,
    ): boolean => middle.payload !== undefined || left.payload === undefined,
    tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
  });

  // The chain from the origin outward, up to the first knot whose fit failed.
    const out: IHumanFreeCurveIntervalsKnot[] = [];
    for (let k: number = 1; k < knots.times.length; ++k) {
      const anchor: IHumanFreeCurveFitAnchor | undefined = knots.payloads[k];
      if (anchor === undefined) break;
      out.push({ ratio: scope.start + sign * knots.times[k]!, anchor });
    }
    return out;
  };
}
