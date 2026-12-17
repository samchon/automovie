import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { turned as pickUpAdjustTurned } from "../../pickup/pick-up-adjust/turned";
import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";
import { lowered as pickUpPostureLowered } from "../../pickup/pick-up-posture/lowered";
import { staggered as pickUpPostureStaggered } from "../../pickup/pick-up-posture/staggered";
import { pickUpAdjustStepped } from "../../pickup/pickUpAdjustStepped";
import type { IChoice as IHumanReachStanceChoice } from "./IChoice";
import type { IChosen as IHumanReachStanceChosen } from "./IChosen";
import type { ITested as IHumanReachStanceTested } from "./ITested";
import { beyondUpright } from "./beyondUpright";

/**
 * The body a hand works from: the entry's where the law's hand reaches from
 * it, else the entry lowered toward the law's place by the bend law's stoop
 * or squat, or a seated body leaned (`pickUpPosture.lowered`), at each of
 * the law's reaches in turn, then, where the law asks, lowered over the
 * stance's free freedoms (`pickUpPosture.staggered`), then turned toward it
 * (`pickUpAdjust.turned`), then, from a standing body, one adjustment step
 * toward it (`pickUpAdjustStepped`): the first of these from which the hand
 * reaches and that the law admits. Whole-body reaching apportions the
 * movement among the legs, the trunk and the arm (Sha and Thomas 2011,
 * arXiv:1108.1940), and a hand's refusal of a place beyond the arm asks the
 * person to bend, turn or step closer first. A standing body's lowering is
 * one candidate of several, left behind on a reach refusal
 * (`attemptHumanTouchStance`); a seated one's refusal stands.
 *
 * Where the law admits (`IChoice.admit`), the stances are offered one after
 * another as a later stage refuses them (`IChosen.next`), every refusal is
 * kept, an unlowered body is neither turned nor stepped toward a place below
 * its reach (`beyondUpright`), and the choice refuses with what the stances
 * broke once none is left; otherwise the first is given, or the last tried
 * where none reaches.
 * Parameter context: The action's context; its entry is the body's start.
 * Parameter side: The working arm.
 * Parameter choice: The law's places, reaches and admission.
 * Returns: The stance and the one a step left from.
 */
export function choose<Result>(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  choice: IHumanReachStanceChoice<Result>,
): IAutoMovieResult<IHumanReachStanceChosen<Result>, IAutoMovieMotionError, null> {
  const admitting: boolean = choice.admit !== undefined;
  const standing: boolean = context.entry.base.kind === "standing";
  // The lowerings' refusals, the staggered search's, and the first stance
  // the law refused.
  const refusals: IAutoMovieMotionError[] = [];
  let refused: boolean = false;
  let offered: number = 0;
  let warnings: readonly IAutoMovieMotionError[] | undefined;
  const search: Generator<IHumanReachStanceChosen<Result>, Final<Result>, undefined> =
    candidates();
  return pull();

  /**
   * The next stance the search offers, with the one after it on demand.
   */
  function pull(): IAutoMovieResult<IHumanReachStanceChosen<Result>, IAutoMovieMotionError, null> {
    const step: IteratorResult<IHumanReachStanceChosen<Result>, Final<Result>> =
      search.next();
    if (!step.done) {
      ++offered;
      if (!admitting) return accepted(step.value);
      let following: ReturnType<typeof pull> | undefined;
      return accepted({
        ...step.value,
        next: (): ReturnType<typeof pull> => (following ??= pull()),
      });
    }
    if (step.value !== null) return step.value;
    if (refusals.length !== 0)
      return { success: false, value: null, errors: [...refusals] };
    return refuseHumanMotion({
      kind: "reach",
      axis: "stance",
      value: offered,
      reason: `${context.subject}: no further stance brings the ${side} hand to its place after the ${offered} offered`,
      fix: "step closer to the place first",
    }, context.entry.time, choice.lower);
  }

  /**
   * The stances in the chooser's order; the last tried, a refusal, or none
   * left once they are spent.
   */
  function* candidates(): Generator<IHumanReachStanceChosen<Result>, Final<Result>, undefined> {
    const { entry }: IHumanReachStanceChoice<Result> = choice;
    if (choice.reaches(entry.result) && admits(entry.result)) {
      yield { stance: null, tested: entry.result, before: entry.result };
      return null;
    }
    let base: IHumanReachStanceTested<Result> = entry;
    // A material contact and its wrist differ by the hand offset. A refused
    // lowering at the contact says nothing about reach at the wrist. Refit
    // the grasp after every successful lowering before choosing the next aim.
    for (const wrist of [false, true]) {
      const reaches: readonly (number | undefined)[] | undefined =
        wrist ? choice.wristReaches : choice.nearer;
      if (reaches === undefined) break;
      for (const reach of reaches) {
        const lowered: ReturnType<typeof pickUpPostureLowered> = pickUpPostureLowered(
          context,
          side,
          wrist ? choice.toward(base.result) : choice.lower,
          reach,
        );
        if (!lowered.success) {
          if (
            standing &&
            lowered.errors.every((
            error: IAutoMovieMotionError,
          ): boolean => error.kind === "reach")
          ) {
            refusals.push(...lowered.errors);
            break;
          }
          return lowered;
        }
        const tried: IPickUpPostureStance = lowered.value;
        warnings = lowered.warnings;
        const result: Result = choice.probe(tried, base.result);
        if (choice.reaches(result) && admits(result))
          yield { stance: tried, tested: result, before: result };
        base = { stance: tried, result };
      }
    }

    // The law's key refused or out of reach, the stance's other freedoms.
    if (standing && choice.stagger !== undefined) {
      const offers: ReturnType<typeof pickUpPostureStaggered> =
        pickUpPostureStaggered(
          context,
          side,
          choice.toward(base.result),
          choice.stagger,
        );
      for (;;) {
        const offer: IteratorResult<IPickUpPostureStance, IAutoMovieResult.IFailure<null, IAutoMovieMotionError>> =
          offers.next();
        if (offer.done === true) {
          refusals.push(...offer.value.errors);
          break;
        }
        // A set-back foot is the stance's own step.
        const result: Result = choice.probe(offer.value, base.result);
        if (choice.reaches(result) && admits(result))
          yield { stance: offer.value, tested: result, before: result };
      }
    }

    // Neither a turn nor a step lowers the trunk.
    if (
      admitting &&
      standing &&
      base === entry &&
      beyondUpright(context, side, choice.lower)
    )
      return null;
    const turned: IPickUpPostureStance = pickUpAdjustTurned(
      context,
      side,
      choice.toward(base.result),
      base.stance,
    );
    const result: Result = choice.probe(turned, base.result);
    const reached: boolean = choice.reaches(result);
    if (reached && admits(result))
      yield { stance: turned, tested: result, before: result };
    if (!standing)
      return reached ? null : last({ stance: turned, tested: result, before: result });
    const stepped: ReturnType<typeof pickUpAdjustStepped> = pickUpAdjustStepped(
      context,
      side,
      choice.toward(result),
      turned,
    );
    if (stepped === null)
      return reached ? null : last({ stance: turned, tested: result, before: result });
    if (!admitting)
      return last({ stance: stepped, tested: undefined, before: result });
    const tested: Result = choice.probe(stepped, result);
    if (choice.reaches(tested) && admits(tested)) {
      yield { stance: stepped, tested, before: result };
      return null;
    }
    return last({ stance: stepped, tested, before: result });
  }

  /**
   * Whether the law admits a stance its hand reaches; its first refusal is
   * kept.
   */
  function admits(result: Result): boolean {
    if (choice.admit === undefined) return true;
    const admitted: IAutoMovieResult<undefined, IAutoMovieMotionError, null> =
      choice.admit(result);
    if (admitted.success) return true;
    if (!refused) refusals.push(...admitted.errors);
    refused = true;
    return false;
  }

  /**
   * The last stance tried where none reaches: given where the law does not
   * admit, or where it admits but nothing was offered or refused.
   */
  function last(chosen: IHumanReachStanceChosen<Result>): Final<Result> {
    return admitting && (refusals.length !== 0 || offered !== 0)
      ? null
      : accepted(chosen);
  }

  function accepted(
    value: IHumanReachStanceChosen<Result>,
  ): IAutoMovieResult.ISuccess<IHumanReachStanceChosen<Result>, IAutoMovieMotionError> {
    return {
      success: true,
      value,
      ...(warnings === undefined ? {} : { warnings }),
    };
  }
}

/**
 * What the search ends with: the last stance tried, a refusal, or null when
 * its stances are spent.
 */
type Final<Result> =
  | IAutoMovieResult<IHumanReachStanceChosen<Result>, IAutoMovieMotionError, null>
  | null;
