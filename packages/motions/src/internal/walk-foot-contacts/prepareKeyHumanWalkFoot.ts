import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IHumanWalkPlan } from "../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkPrint } from "../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../walk-footprints/IHumanWalkStep";
import type { IHumanWalkFootKey } from "./IHumanWalkFootKey";
import { WALK_FOOT_LEAVING_PITCH as LEAVING } from "./WALK_FOOT_LEAVING_PITCH";
import { WALK_FOOT_RISING_PITCH as RISING } from "./WALK_FOOT_RISING_PITCH";
import { WALK_FOOT_STRIKING_PITCH as STRIKING } from "./WALK_FOOT_STRIKING_PITCH";
import { flatWalkFootKey as flat } from "./flatWalkFootKey";
import { prepareRocked } from "./prepare-key-human-walk-foot/prepareRocked";
import { prepareSwung } from "./prepare-key-human-walk-foot/prepareSwung";

/**
 * One foot's keys over a walk: each stance on the three rockers, heel, ankle
 * and ball, with the point it turns about fixed on the ground, and each swing
 * lifted between its two stances (Perry and Burnfield, normal gait kinematics).
 *
 * A foot strikes on its heel with the toes 20 degrees up, lies flat from 10 %
 * to 40 % of the stride, has its heel 20 degrees up as the other foot strikes
 * at 50 % and leaves at 60 % with it 45 degrees up. The first foot leaves and
 * the closing one lands flat. Seconds count from the first foot's leaving.
 */
export function prepareKeyHumanWalkFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (plan: IHumanWalkPlan) => IHumanWalkFootKey[] {
  const onBall: ReturnType<typeof prepareRocked> = prepareRocked(
    prepareHumanFootOffset(body, side, "mtp")(),
  );
  const onHeel: ReturnType<typeof prepareRocked> = prepareRocked(
    prepareHumanFootOffset(body, side, "heel")(),
  );
  const rising: ReturnType<typeof onBall> = onBall(RISING);
  const leaving: ReturnType<typeof onBall> = onBall(LEAVING);
  const striking: ReturnType<typeof onHeel> = onHeel(-STRIKING);
  const swung: ReturnType<typeof prepareSwung> = prepareSwung(body);
  return (plan: IHumanWalkPlan): IHumanWalkFootKey[] => {
  // The feet alternate from the one that leads.
    const leads: boolean = plan.entered[0].side === side;
    const own: readonly IHumanWalkStep[] = plan.steps.filter(
      (_: IHumanWalkStep, i: number): boolean => (i % 2 === 0) === leads,
    );
    const first: IHumanWalkPrint = leads ? plan.entered[0] : plan.entered[1];
    return [
    { ...flat(first, 0) },
    ...own.flatMap(
      (step: IHumanWalkStep, i: number): IHumanWalkFootKey[] => {
        const from: IHumanWalkPrint = own[i - 1] ?? first;
        const closing: boolean = step === plan.steps[plan.steps.length - 1];
        const last: boolean = i === own.length - 1;
        return [
          ...(step.lifts === 0
            ? []
            : [
                flat(from, step.lifts - 0.4 * plan.period),
                rising(from, step.lifts - 0.2 * plan.period),
                leaving(from, step.lifts),
              ]),
          swung(from, step),
          ...(closing
            ? [flat(step, step.lands)]
            : [
                striking(step, step.lands),
                flat(step, step.lands + 0.2 * plan.period),
              ]),
          ...(last && !closing ? [flat(step, plan.end)] : []),
        ];
      },
    ),
  ].filter(
    (
      key: IHumanWalkFootKey,
      i: number,
      keys: readonly IHumanWalkFootKey[],
    ): boolean => i === 0 || key.time > keys[i - 1]!.time,
  );
  };
}
