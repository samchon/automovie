import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";
import type { IHumanFreeCurveIntervalsKnot } from "./IHumanFreeCurveIntervalsKnot";
import type { IPrepareHumanFreeCurvePrepared as IPrepared } from "./IPrepareHumanFreeCurvePrepared";
import { humanPostureRawEligible } from "./humanPostureRawEligible";
import { prepareHumanFreeCurveIntervals } from "./prepareHumanFreeCurveIntervals";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";

/**
 * The origin and the knots toward each end, solved with the native FK source,
 * and the swivel trajectory through them; none where no origin is observable.
 */
export function prepareHumanFreeCurveKnots(
  at: (ratio: number) => IAutoMovieMotionHumanPosture,
  cold: IHumanFreeCurveFitFits["cold"],
  observe: IHumanFreeCurveFitFits["observe"],
  correct: IHumanFreeCurveFitFits["correct"],
): IPrepared | undefined {
  const initial: IAutoMovieMotionHumanPosture = at(0);
  if (
    initial.rotation !== undefined ||
    !humanPostureRawEligible(initial) ||
    Object.keys(initial.limbs).length === 0
  )
    return undefined;
  let pivot: number = 0;
  let origin: IHumanFreeCurveFitAnchor | undefined = observe(
    cold(0, initial),
    initial,
  );
  if (origin === undefined) {
    const raw: IAutoMovieMotionHumanPosture = at(0.5);
    origin = observe(cold(0.5, raw), raw);
    pivot = 0.5;
  }
  if (origin === undefined) return undefined;
  const intervals: ReturnType<typeof prepareHumanFreeCurveIntervals> = prepareHumanFreeCurveIntervals(
    { at, correct },
  );
  function chain(end: number): IHumanFreeCurveIntervalsKnot[] {
    return intervals({
      start: pivot,
      end,
      origin: origin!,
    });
  }
  const knots: IHumanFreeCurveIntervalsKnot[] = [
    ...(pivot > 0 ? chain(0).reverse() : []),
    { ratio: pivot, anchor: origin },
    ...chain(1),
  ];

  // Every knot fits the origin's legs on the origin's branches (the gates
  // require it), so each leg's swivel is one coordinate of the trajectory,
  // unwrapped along the knots, each step its shortest turn.
  const limbs: AutoMovieHumanLimb[] = (
    Object.entries(origin.seeds) as [
      AutoMovieHumanLimb,
      IAutoMovieSwivelSeed | null | undefined,
    ][]
  )
    .filter(
      ([, seed]: [
        AutoMovieHumanLimb,
        IAutoMovieSwivelSeed | null | undefined,
      ]): boolean => seed !== null && seed !== undefined,
    )
    .map(
      ([limb]: [
        AutoMovieHumanLimb,
        IAutoMovieSwivelSeed | null | undefined,
      ]): AutoMovieHumanLimb => limb,
    );
  const swivels: number[][] = knots.map((knot): number[] =>
    limbs.map((limb): number => knot.anchor.seeds[limb]!.swivel),
  );
  const unwrapped: readonly number[][] = swivels.reduce(
    (rows: readonly number[][], row: number[]): readonly number[][] => {
      const before: number[] | undefined = rows.at(-1);
      return [
        ...rows,
        row.map((swivel: number, c: number): number => {
          if (before === undefined) return swivel;
          const turn: number = swivel - before[c]!;
          return before[c]! + turn - 360 * Math.round(turn / 360);
        }),
      ];
    },
    [],
  );
  return {
    pivot,
    ratios: knots.map(
      (knot: IHumanFreeCurveIntervalsKnot): number => knot.ratio,
    ),
    anchors: knots.map(
      (knot: IHumanFreeCurveIntervalsKnot): IHumanFreeCurveFitAnchor =>
        knot.anchor,
    ),
    limbs,
    turns: unwrapped.map((values: number[], k: number): number[] =>
      values.map(
        (v: number, c: number): number => v - swivels[k]![c]!,
      ),
    ),
    trajectory: prepareHumanKnotTrajectory(
      unwrapped.map(
        (position: number[]): { position: number[]; dwell: number } => ({
          position,
          dwell: 0,
        }),
      ),
      {
        kind: "fixed",
        times: knots.map(
          (knot: IHumanFreeCurveIntervalsKnot): number => knot.ratio,
        ),
      },
    ),
  };
}
