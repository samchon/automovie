import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieMotionHumanWeaponHeld,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";
import { plan as humanSupportCarryPlan } from "../../carrier-support/human-support-carry/plan";

/**
 * A presenting plan over a carrier: carried by the support it is entered on
 * (`HumanSupportCarry`), claiming the trunk's turn and the holding arms and
 * hands, so it runs over a stand, a ride or a stance on a moving floor; a
 * plan that carries the body itself is returned as made. An aimed weapon
 * keeps its line on the target at every second (`HumanSupportAim`).
 */
export function humanWeaponHeldCarried(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IWield>,
  s: IAutoMovieMotionHumanWeaponHeld.ISetup,
  plan: IAutoMovieMotionHumanActionPlan,
  aim?: IAutoMovieMotionHumanSupportAim.IAim,
): IAutoMovieMotionHumanActionPlan {
  const side: AutoMovieHumanSide = s.tool.side;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  // A weapon held in one hand leaves the other arm free for an action
  // over it (a bow's string drawn over its presentation); one held in
  // both hands yields nothing.
  const yielding: IAutoMovieMotionHumanActionPlan =
    s.support === null
      ? { ...plan, yields: [`${other}Arm`, `${other}Hand`] }
      : plan;
  if (context.carrier === undefined) return yielding;
  return humanSupportCarryPlan(
    context,
    yielding,
    [
      "trunkTurn",
      `${side}Arm`,
      `${side}Hand`,
      ...(s.support === null
        ? []
        : ([`${other}Arm`, `${other}Hand`] as const)),
    ],
    aim,
  );
}
