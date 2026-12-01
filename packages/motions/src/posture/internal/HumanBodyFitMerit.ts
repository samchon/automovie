import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanBodyFitTypes, IAutoMovieMotionHumanBodyFitTypesBalance, IAutoMovieMotionHumanFitGoals, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMoviePoseResolution } from "@automovie/interface";

import { HumanFitBalance } from "./HumanFitBalance";
import { HumanFloorReading } from "./HumanFloorReading";
import { prepareHumanPoseResolution } from "./prepareHumanPoseResolution";
import type { IHumanFitPairsPair } from "./IHumanFitPairsPair";
import type { IHumanFitPairsGap } from "./IHumanFitPairsGap";
import { humanFitPairGap } from "./humanFitPairGap";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import { humanBodyFitLowest } from "./humanBodyFitLowest";
import type { IHumanBodyFitRowsReading } from "./HumanBodyFitRows";
import { HUMAN_BODY_FIT_TOLERANCE } from "./HUMAN_BODY_FIT_TOLERANCE";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "./HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
import type { IHumanBodyFitMeritMisses } from "./IHumanBodyFitMeritMisses";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { IHumanFloorReadingReading } from "./IHumanFloorReadingReading";
import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";
import { humanFitTargetsMisses } from "./HumanFitTargets";
import { humanFitVariablesWritten } from "./HumanFitVariables";
import { humanFitVariablesWeight } from "./HumanFitVariables";
import { humanFitGoalsRead } from "./humanFitGoalsRead";
import { humanFitGoalsBounds } from "./humanFitGoalsBounds";
import { humanFitGoalsDirections } from "./HumanFitGoals";

/*
 * The merit of a fit.
 * Parameter props: The fit's resolved inputs.
 * Returns: Its evaluation and its feasibility.
 */
export function HumanBodyFitMerit(
  props: IHumanBodyFitMeritProps,
): IHumanBodyFitMeritMerit {
  const {
    body,
    posture,
    variables,
    targets,
    bearing,
    pairs,
    key,
    price,
  }: Pick<IHumanBodyFitMeritProps, Of> = props;
  const n: number = variables.length;
  const BAND: number = HUMAN_BODY_FIT_BAND;
  const MM: number = HUMAN_BODY_FIT_MM;
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();

  // The points the named bearing parts bear on at a reading: each of their
  // support candidates within the bearing margin of the part's lowest,
  // with the bone each rides, so the base moves with them in the rows.
  const named: Set<string> = new Set(
    props.balance?.type === "parts"
      ? props.balance.parts.map((p: RegExp): string => p.source)
      : [],
  );
  function supports(r: IHumanFloorReadingReading): IOfSupports {
    const out: IAutoMovieVector3[] = [];
    const owners: AutoMovieHumanoidBone[] = [];
    bearing.forEach((part: RegExp, k: number): void => {
      if (!named.has(part.source)) return;
      const mine: Set<number> = new Set(r.members[k] ?? []);
      r.heights.forEach((h: number, c: number): void => {
        if (mine.has(r.of[c]!) && h <= r.parts[k]! + HUMAN_FOOT_BEARING) {
          out.push(r.spots[c]!);
          owners.push(r.owners[r.of[c]!]!);
        }
      });
    });
    return { points: out, owners };
  }
  function read(x: Float64Array): IHumanBodyFitRowsReading {
    const written: IAutoMovieMotionHumanPosture = humanFitVariablesWritten(
      variables,
      posture,
      x,
    );
    const r: IHumanFloorReadingReading = HumanFloorReading(
      body,
      written,
      bearing,
      targets,
      resolution,
    );
    const measured: IHumanBodyFitRowsReading = {
      ...r,
      ...humanFitGoalsRead(body, r.bones, props.angles, props.centre),
      written,
    };
    if (props.balance === undefined) return measured;
    if (props.balance.type === "feet")
      return {
        ...measured,
        balance: HumanFitBalance(body, r.bones, undefined, measured.centre),
      };
    const bearers: IOfReadBearers = supports(r);
    return {
      ...measured,
      balance: HumanFitBalance(
        body,
        r.bones,
        bearers.points,
        measured.centre,
        bearers.owners,
      ),
    };
  }
  function beyond(miss: number): number {
    return Math.max(0, miss - BAND);
  }

  // What a reading misses by, row by row: the merit's and the feasibility's
  // one reading of the rows the model linearises.
  function misses(
    r: IHumanBodyFitRowsReading,
    lowest: ReadonlySet<number>,
    gaps: IHumanFitPairsGap[],
  ): IHumanBodyFitMeritMisses {
    let centreDelta: IAutoMovieVector3 | undefined;
    const floor: number[] = r.heights.map((h: number, c: number): number =>
      lowest.has(c) ? Math.abs(h) : -h,
    );
    const goals: number[][] = targets.map(
      (t: IAutoMovieMotionHumanBodyFitTypes.ITarget, k: number): number[] =>
        humanFitTargetsMisses(t, r, k),
    );
    return {
      floor,
      balance: (r.balance?.inside ?? []).map((d: number): number => -d),
      goals,
      angles: props.angles.map(
        (target: IAutoMovieMotionHumanFitGoals.IAngle, k: number): number => {
          const [lo, hi]: readonly [number, number] =
            humanFitGoalsBounds(target);
          return r.angles[k]! - Math.min(hi, Math.max(lo, r.angles[k]!));
        },
      ),
      centre:
        props.centre === undefined
          ? []
          : humanFitGoalsDirections(props.centre).map(
              (axis: IAutoMovieVector3): number =>
                AutoMovieEngineVector3.dot(
                  (centreDelta ??= AutoMovieEngineVector3.subtract(
                    r.centre!,
                    props.centre!.point,
                  )),
                  axis,
                ),
            ),
      pairs: pairs.map((pair: IHumanFitPairsPair, k: number): number => {
        const gap: IHumanFitPairsGap = humanFitPairGap(r.bones, pair);
        gaps[k] = gap;
        return -gap.distance;
      }),
    };
  }

  /*
   * The original one-sided feasibility predicate, shared across its separate
   * row families.
   */
  function inside(d: number): boolean {
    return d <= HUMAN_BODY_FIT_TOLERANCE;
  }

  /*
   * The original two-sided feasibility predicate, with the same absolute
   * tolerance.
   */
  function close(d: number): boolean {
    return Math.abs(d) <= HUMAN_BODY_FIT_TOLERANCE;
  }

  /*
   * Visit array iterators in order, preserving the original spread's treatment
   * of sparse holes.
   */
  function all(
    values: readonly number[],
    test: (d: number) => boolean,
  ): boolean {
    for (const value of values) if (!test(value)) return false;
    return true;
  }
  return {
    evaluate: (x: Float64Array): IHumanBodyFitMeritEvaluation => {
      const r: IHumanBodyFitRowsReading = read(x);
      const touching: number[] = humanBodyFitLowest(r);
      const touchingSet: ReadonlySet<number> = new Set(touching);
      const gaps: IHumanFitPairsGap[] = new Array(pairs.length);
      const m: IHumanBodyFitMeritMisses = misses(r, touchingSet, gaps);
      let pull: number = 0;
      for (let i: number = 0; i < n; i++)
        pull +=
          0.5 *
          humanFitVariablesWeight(variables[i]!) *
          (x[i]! - key[i]!) ** 2;
      // Each row's violation is one of sco's `cnt_viols`: the loop reads
      // their sum and their greatest.
      const summed: ISummed = { violation: 0, greatest: 0 };
      function add(term: number): void {
        summed.violation += term;
        summed.greatest = Math.max(summed.greatest, term);
      }
      for (const d of m.floor) add(beyond(d));
      for (const d of m.balance) add(beyond(d));
      for (const d of m.pairs) add(beyond(d));
      m.goals.forEach((g: number[], k: number): void => {
        const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = targets[k]!;
        const share: number =
          target.required === true ? 1 : (target.price ?? price) / price;
        g.forEach((d: number, j: number): void => {
          // A physical maximum distance has no extra numerical radius.
          add(
            share *
              (target.bound !== undefined && j === 0
                ? Math.max(0, d)
                : target.required === true
                  ? Math.abs(d)
                  : beyond(Math.abs(d))),
          );
        });
      });
      m.angles.forEach((d: number, k: number): void => {
        // A measured interval is held to its own ends, with no numerical
        // band beyond them (`HumanBodyFitRows.rows`); one value keeps it.
        const [lo, hi]: readonly [number, number] = humanFitGoalsBounds(
          props.angles[k]!,
        );
        add(
          ((props.angles[k]!.price ?? price) / price) *
            (hi > lo ? Math.abs(d) : beyond(Math.abs(d))),
        );
      });
      for (const d of m.centre)
        add(((props.centre?.price ?? price) / price) * beyond(Math.abs(d)));
      return {
        objective: pull,
        violation: summed.violation * MM,
        greatest: summed.greatest * MM,
        r,
        misses: m,
        touching,
        touchingSet,
        gaps,
      };
    },
    holds: (m: IHumanBodyFitMeritMisses): boolean =>
      all(m.floor, inside) &&
      all(m.balance, inside) &&
      all(m.pairs, inside) &&
      all(m.angles, close) &&
      all(m.centre, close) &&
      m.goals.every((g: number[], k: number): boolean => {
        const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = targets[k]!;
        const tolerance: number =
          target.required === true
            ? HUMAN_BODY_FIT_REQUIRED_TOLERANCE
            : HUMAN_BODY_FIT_TOLERANCE;
        return g.every((d: number, j: number): boolean =>
          target.bound !== undefined && j === 0
            ? d <= 0
            : Math.abs(d) <= tolerance,
        );
      }),
  };
}

/*
 * The merit's inputs.
 */
export interface IHumanBodyFitMeritProps extends Pick<
  IAutoMovieMotionHumanBodyFitTypes.IProps,
  Props
> {
  balance?: IAutoMovieMotionHumanBodyFitTypesBalance;

  /*
   * The variables moved.
   */
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[];

  /*
   * The goals.
   */
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[];

  /*
   * The geometric included-angle goals.
   */
  angles: readonly IAutoMovieMotionHumanFitGoals.IAngle[];

  /*
   * Each part that bears on the floor.
   */
  bearing: readonly RegExp[];

  /*
   * The fold pairs kept apart.
   */
  pairs: readonly IHumanFitPairsPair[];

  /*
   * The preferred posture's variables, the objective's centre.
   */
  key: Float64Array;

  /*
   * The price of a millimetre a contact misses by (`HumanBodyFit.PRICE`).
   */
  price: number;
}

interface IOfReadBearers {
  points: IAutoMovieVector3[];
  owners: AutoMovieHumanoidBone[];
}

interface IOfSupports {
  points: IAutoMovieVector3[];
  owners: AutoMovieHumanoidBone[];
}

type Of =
  | "body"
  | "posture"
  | "variables"
  | "targets"
  | "bearing"
  | "pairs"
  | "key"
  | "price";

type Props = "body" | "posture" | "centre";

/*
 * The rows' violations as they are added: their sum and their greatest.
 */
interface ISummed {
  /*
   * The sum, in the misses' units.
   */
  violation: number;

  /*
   * The greatest single row's, in the same units.
   */
  greatest: number;
}
