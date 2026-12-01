import type { IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { HumanFitGoals } from "./HumanFitGoals";
import { HumanFitTargets } from "./HumanFitTargets";
import { humanFitBalanceVelocities } from "./humanFitBalanceVelocities";
import type { IHumanFitBalanceReading } from "./HumanFitBalance";
import { humanFitBalanceAt } from "./HumanFitBalance";
import { humanFitBalanceSlopes } from "./HumanFitBalance";
import { humanJacobianVelocityY } from "./humanJacobianVelocityY";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanFloorReadingReading } from "./IHumanFloorReadingReading";

/*
 * A step's rows, but the floor's under the colliders.
 * Parameter step: The step.
 * Returns: The rows of the contacts, the targets and the balance.
 */
export function HumanBodyFitRows(
  step: IHumanBodyFitRowsStep,
): IHumanBodyFitRowsRead[] {
  const { at, motions }: Pick<IHumanBodyFitRowsStep, Of> = step;
  const all: readonly number[] = step.index;
  const rows: IHumanBodyFitRowsRead[] = [];
  function equal(
    key: string,
    f: (r: IHumanBodyFitRowsReading) => number,
    goal: number,
    coef: number[],
    weight: number | undefined,
    upper: number = goal,
  ): void {
    const value: number = f(at);
    const miss: number = (goal - value) * HUMAN_BODY_FIT_MM;

    // A soft equality carries the numerical band. A required contact or a
    // physical interval retains the specified ends (`HumanBodyFitMerit`).
    const band: number =
      weight === undefined || upper > goal ? 0 : HUMAN_BODY_FIT_BAND;
    rows.push({
      row: {
        key,
        index: all,
        coef,
        l: miss - band * HUMAN_BODY_FIT_MM,
        u: (upper - value + band) * HUMAN_BODY_FIT_MM,
        weight,
      },
      f,
    });
  }

  // A part bears on the support candidates the solve holds (`touching`),
  // each a smooth row of its own, so a planted sole bears where it touches
  // and no row follows a least that turns from one point to another.
  for (const c of step.touching)
    equal(
      `touch:${c}`,
      (r: IHumanBodyFitRowsReading): number => r.heights[c]!,
      0,
      low(step, c),
      step.price,
    );
  rows.push(...HumanFitTargets.rows(step, equal, HUMAN_BODY_FIT_MM));

  // Centre goals request these at their original post-angle phase; balance
  // then consumes the same completed columns for this unchanged model.
  let massColumns: readonly IAutoMovieVector3[] | undefined;
  const readColumns: (() => readonly IAutoMovieVector3[]) | undefined =
    step.centre === undefined || at.balance === undefined
      ? undefined
      : (): readonly IAutoMovieVector3[] => {
          if (massColumns === undefined)
            massColumns = humanFitBalanceVelocities(
              step.body,
              at.bones,
              motions,
            );
          return massColumns;
        };
  HumanFitGoals.rows(step, equal, HUMAN_BODY_FIT_MM, readColumns);

  // The centre of mass inside each half-plane of the base of support, the
  // half-planes read where the step starts and moved with their corners'
  // bones (`humanFitBalanceSlopes`); a trial is measured on the same
  // half-planes through its own corners (`humanFitBalanceAt`), the
  // function the row linearises.
  if (at.balance !== undefined) {
    const balance: IHumanFitBalanceReading = at.balance;
    humanFitBalanceSlopes(
      step.body,
      at.bones,
      motions,
      at.balance,
      readColumns?.(),
    ).forEach((slope: number[], e: number): void => {
      function inside(r: IHumanBodyFitRowsReading): number {
        return r === at
          ? balance.inside[e]!
          : humanFitBalanceAt(balance, e, r.bones, r.balance!.com);
      }
      rows.push({
        row: {
          key: `balance:${e}`,
          index: all,
          coef: slope.map(
            (v: number, i: number): number =>
              v * step.units[i]! * HUMAN_BODY_FIT_MM,
          ),
          l: (-inside(at) - HUMAN_BODY_FIT_BAND) * HUMAN_BODY_FIT_MM,
          u: Infinity,
          weight: step.price,
        },
        f: inside,
      });
    });
  }
  return rows;
}

/*
 * A posture's reading for a fit, with its balance when the fit keeps one.
 */
export type IHumanBodyFitRowsReading = IHumanFloorReadingReading &
  HumanFitGoals.IReading &
  IReading2;

/*
 * The floor's rows under the support candidates given one: none under the
 * floor.
 * Parameter step: The step.
 * Parameter rowed: The candidates, as indices into the reading's heights.
 * Returns: One row per candidate.
 */
export function humanBodyFitFloorRows(step: IHumanBodyFitRowsStep, rowed: ReadonlySet<number>): IHumanBodyFitRowsRead[] {
  const all: readonly number[] = step.index;
  return Array.from(
    rowed,
    (s: number): IHumanBodyFitRowsRead => ({
      row: {
        key: `low:${s}`,
        index: all,
        coef: low(step, s),
        l: (-step.at.heights[s]! - HUMAN_BODY_FIT_BAND) * HUMAN_BODY_FIT_MM,
        u: Infinity,
        weight: step.price,
      },
      f: (r: IHumanBodyFitRowsReading): number => r.heights[s]!,
    }),
  );
}

/*
 * A slope in millimetres per solved unit from a reading's rate per a variable's
 * own unit.
 */
function scaled(
  step: IHumanBodyFitRowsStep,
  rate: (m: IAutoMovieMotionHumanJacobian.IMotion) => number,
): number[] {
  return step.motions.map(
    (m: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
      rate(m) * step.units[i]! * HUMAN_BODY_FIT_MM,
  );
}

/*
 * A support candidate's height's slope: its point's, riding its collider's
 * bone.
 */
function low(step: IHumanBodyFitRowsStep, c: number): number[] {
  return scaled(step, (m: IAutoMovieMotionHumanJacobian.IMotion): number =>
    humanJacobianVelocityY(
      m,
      step.at.owners[step.at.of[c]!]!,
      step.at.spots[c]!,
    ),
  );
}

/*
 * The alternatives of `Of`'s site.
 */
type Of = "at" | "motions";

/*
 * The record of `IReading2`'s site.
 */
type IReading2 = {
  /*
   * Exact source clinical posture used for this reading's resolution/FK; kept
   * unchanged while current Jacobian and final result consume it.
   */
  written: IAutoMovieMotionHumanPosture;

  /*
   * Requested base-of-support reading on these same bones.
   */
  balance?: IHumanFitBalanceReading;
};
