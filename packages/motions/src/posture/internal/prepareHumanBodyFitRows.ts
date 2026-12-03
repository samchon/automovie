import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_BAND } from "./HUMAN_BODY_FIT_BAND";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import type { IHumanBodyFitRowsRead } from "./IHumanBodyFitRowsRead";
import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { IHumanFitBalanceReading } from "./IHumanFitBalanceReading";
import { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";
import { prepareHumanFitBalanceAt } from "./prepareHumanFitBalanceAt";
import { prepareHumanFitBalanceSlopes } from "./prepareHumanFitBalanceSlopes";
import { prepareHumanFitBalanceVelocities } from "./prepareHumanFitBalanceVelocities";
import { prepareHumanFitGoalsRows } from "./prepareHumanFitGoalsRows";
import { prepareHumanFitTargetsRows } from "./prepareHumanFitTargetsRows";

/*
 * A step's rows, but the floor's under the colliders.
 * Parameter fixed: What every step of the fit shares.
 * Parameter moves: Which bones each variable moves.
 * Returns: The reader of the rows of the contacts, the targets and the balance
 * at a step.
 */
export function prepareHumanBodyFitRows(
  fixed: Omit<IHumanBodyFitRowsStep, Live>,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
): (step: Pick<IHumanBodyFitRowsStep, Live>) => IHumanBodyFitRowsRead[] {
  const all: readonly number[] = fixed.index;
  const targetRows: ReturnType<typeof prepareHumanFitTargetsRows> =
    prepareHumanFitTargetsRows(fixed, moves, HUMAN_BODY_FIT_MM);
  const goalRows: ReturnType<typeof prepareHumanFitGoalsRows> =
    prepareHumanFitGoalsRows(fixed, moves, HUMAN_BODY_FIT_MM);
  const velocities: ReturnType<typeof prepareHumanFitBalanceVelocities> =
    prepareHumanFitBalanceVelocities(fixed.body, moves);
  const low: ReturnType<typeof prepareHumanBodyFitRowsLow> =
    prepareHumanBodyFitRowsLow(fixed);
  const slopes: ReturnType<typeof prepareHumanFitBalanceSlopes> =
    prepareHumanFitBalanceSlopes(fixed.body);
  return (
    live: Pick<IHumanBodyFitRowsStep, Live>,
  ): IHumanBodyFitRowsRead[] => {
    const step: IHumanBodyFitRowsStep = { ...fixed, ...live };
    const { at, motions }: Pick<IHumanBodyFitRowsStep, Live> = live;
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
    rows.push(...targetRows(step, equal));

  // The centre goals and the balance consume the same columns of the mass's
  // centre.
    const columns: readonly IAutoMovieVector3[] | undefined =
    at.balance === undefined ? undefined : velocities(at.bones, motions);
    goalRows(
      step,
      equal,
      columns === undefined
        ? undefined
        : (): readonly IAutoMovieVector3[] => columns,
    );

  // The centre of mass inside each half-plane of the base of support, the
  // half-planes read where the step starts and moved with their corners'
  // bones (`humanFitBalanceSlopes`); a trial is measured on the same
  // half-planes through its own corners (`humanFitBalanceAt`), the
  // function the row linearises.
    if (at.balance !== undefined) {
      const balance: IHumanFitBalanceReading = at.balance;
      slopes(at.bones, motions, at.balance, columns).forEach(
      (slope: number[], e: number): void => {
      const other: ReturnType<typeof prepareHumanFitBalanceAt> =
        prepareHumanFitBalanceAt(balance, e);
      function inside(r: IHumanBodyFitRowsReading): number {
        return r === at
          ? balance.inside[e]!
          : other(r.bones, r.balance!.com);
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
  };
}

/*
 * What a step alone knows of the fit.
 */
type Live = "at" | "motions" | "price" | "touching";
