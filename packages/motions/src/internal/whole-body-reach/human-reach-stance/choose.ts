import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { turned as pickUpAdjustTurned } from "../../pickup/pick-up-adjust/turned";
import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";
import { lowered as pickUpPostureLowered } from "../../pickup/pick-up-posture/lowered";
import { pickUpAdjustStepped } from "../../pickup/pickUpAdjustStepped";
import { prepareAttemptHumanTouchStance } from "../../touch-placement/prepareAttemptHumanTouchStance";
import type { IChoice as IHumanReachStanceChoice } from "./IChoice";
import type { IChosen as IHumanReachStanceChosen } from "./IChosen";
import type { ITested as IHumanReachStanceTested } from "./ITested";

/**
 * The body a hand works from: the entry's where the law's hand reaches from
 * it, else the entry lowered toward the law's place by the bend law's stoop
 * or squat, or a seated body leaned (`pickUpPosture.lowered`), at each of
 * the law's reaches in turn, then turned toward it (`pickUpAdjust.turned`),
 * then, from a standing body, one adjustment step toward it
 * (`pickUpAdjustStepped`): the first of these from which the hand reaches.
 * Whole-body reaching apportions the movement among the legs, the trunk and
 * the arm (Sha and Thomas 2011, arXiv:1108.1940), and a hand's refusal of a
 * place beyond the arm asks the person to bend, turn or step closer first.
 * A standing body's lowering is one candidate of several, left behind on a
 * reach refusal (`attemptHumanTouchStance`); a seated one's
 * refusal stands.
 * Parameter context: The action's context; its entry is the body's start.
 * Parameter side: The working arm.
 * Parameter choice: The law's places, reaches and admission.
 * Returns: The stance and the one a step left from.
 */
export function choose<Result>(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  choice: IHumanReachStanceChoice<Result>,
): IHumanReachStanceChosen<Result> {
  const { entry }: IHumanReachStanceChoice<Result> = choice;
  if (choice.reaches(entry.result))
    return { stance: null, tested: entry.result, before: entry.result };
  const standing: boolean = context.entry.base.kind === "standing";
  let base: IHumanReachStanceTested<Result> = entry;
  for (const reach of choice.nearer) {
    function lowering(grip: IAutoMovieVector3): IPickUpPostureStance {
      return pickUpPostureLowered(context, side, grip, reach);
    }
    const tried: IPickUpPostureStance | null = standing
      ? (prepareAttemptHumanTouchStance(lowering)(choice.lower) ?? null)
      : lowering(choice.lower);
    if (tried === null) break;
    const result: Result = choice.probe(tried, base.result);
    if (choice.reaches(result))
      return { stance: tried, tested: result, before: result };
    base = { stance: tried, result };
  }
  const turned: IPickUpPostureStance = pickUpAdjustTurned(
    context,
    side,
    choice.toward(base.result),
    base.stance,
  );
  const result: Result = choice.probe(turned, base.result);
  if (choice.reaches(result) || !standing)
    return { stance: turned, tested: result, before: result };
  const stepped = pickUpAdjustStepped(
    context,
    side,
    choice.toward(result),
    turned,
  );
  return stepped === null
    ? { stance: turned, tested: result, before: result }
    : { stance: stepped, tested: undefined, before: result };
}
