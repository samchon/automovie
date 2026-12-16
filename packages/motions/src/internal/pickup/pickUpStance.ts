import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { NEARER } from "../whole-body-reach/human-reach-stance/NEARER";
import { choose as humanReachStanceChoose } from "../whole-body-reach/human-reach-stance/choose";
import { entered as humanReachStanceEntered } from "../whole-body-reach/human-reach-stance/entered";
import { ARM as PICK_UP_LIFT_ARM } from "./pick-up-lift/ARM";
import type { IRaise as IPickUpLiftRaise } from "./pick-up-lift/IRaise";
import { raise as pickUpLiftRaise } from "./pick-up-lift/raise";
import type { IStance as IPickUpPostureStance } from "./pick-up-posture/IStance";
import type { ISearched as IPickUpSearchSearched } from "./pick-up-search/ISearched";
import type { IChosen as IPickUpStanceChosen } from "./pick-up-stance/IChosen";
import { pickUpAdjustStepped } from "./pickUpAdjustStepped";
import { preparePickUpSearch } from "./preparePickUpSearch";
import { preparePickUpStanceArm } from "./preparePickUpStanceArm";

/**
 * The body a pick up acts from.
 * Parameter context: The pick up's context.
 * Parameter side: The reaching arm.
 * Parameter lift: The asked lift, metres.
 * Parameter authored: The grip as the archetype declares it.
 * Parameter carried: World displacement accumulated before lifting a moving prop,
 * metres.
 * Parameter closure: The prop's world frame at moving grasp closure, or omitted for
 * ordinary pickup.
 * Parameter clear: Whether the pick up must keep its reaching arm out of its own
 * body: a stance is then admitted only where it does
 * (`preparePickUpStanceArm`), a standing body is also lowered over its
 * stance's free freedoms (`pickUpPosture.staggered`), and the next admitted
 * stance follows on demand (`IChosen.next`).
 * Returns: The grasp, the stance and the raise.
 * When the entry neither stands nor sits and the grip is
 * beyond the arm, or the lowering refuses a body that does not stand; where
 * the pick up clears its body, when no stance is admitted.
 */
export function pickUpStance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  lift: number,
  authored: IAutoMovieMotionHumanGrasp.ITarget,
  carried?: IAutoMovieVector3,
  closure?: IAutoMovieRigidTransform,
  clear: boolean = false,
): IAutoMovieResult<IPickUpStanceChosen, IAutoMovieMotionError, null> {
  const searching: ReturnType<typeof preparePickUpSearch> = preparePickUpSearch(
    context,
    side,
    lift,
    authored,
    carried,
    closure,
  );
  if (!searching.success) return searching;
  const seek: typeof searching.value = searching.value;
  const searched: readonly IAutoMovieMotionError[] = searching.warnings ?? [];
  // The grasp chosen from the body the one chooser gives
  // (`humanReachStance.choose`): the entry's where its arm reaches the
  // grasp found from it, else the entry lowered toward the grip by the
  // lowering's own reach (`pickUpPosture`), turned toward the grasp the
  // stance finds, or, standing, stepped one step toward it.
  const standing: boolean = context.entry.base.kind === "standing";
  const arm: number = context.body.measure.upperArm + context.body.measure.forearm;
  const entry: IPickUpPostureStance = humanReachStanceEntered(
    context.entry.posture,
  );
  const entered: IPickUpSearchSearched = seek(entry);
  const admit: ReturnType<typeof preparePickUpStanceArm> | undefined = clear
    ? preparePickUpStanceArm(context, side, authored, lift)
    : undefined;
  return settle(
    humanReachStanceChoose<IPickUpSearchSearched>(
      context,
      side,
      {
        lower: authored.point,
        nearer: [undefined],
        get wristReaches(): readonly number[] | undefined {
          if (!standing || closure !== undefined) return undefined;
          return NEARER.map((ratio: number): number => ratio * arm);
        },
        entry: { stance: entry, result: entered },
        probe: seek,
        toward: (found): IAutoMovieVector3 => found.chosen.wrist.point,
        reaches: (found: IPickUpSearchSearched): boolean => found.withinReach,
        ...(admit === undefined ? {} : { admit, stagger: arm }),
      },
    ),
  );

  /**
   * The chosen stance's grasp and raise, and the next stance's on demand.
   */
  function settle(
    prepared: ReturnType<typeof humanReachStanceChoose<IPickUpSearchSearched>>,
  ): IAutoMovieResult<IPickUpStanceChosen, IAutoMovieMotionError, null> {
    const warnings: IAutoMovieMotionError[] = [
      ...searched,
      ...(prepared.warnings ?? []),
    ];
    if (!prepared.success)
      return warnings.length === 0 ? prepared : { ...prepared, warnings };
    const chosen: typeof prepared.value = prepared.value;
    const continued: typeof chosen.next = chosen.next;
    let following: ReturnType<typeof settle> | undefined;
    const next: IPickUpStanceChosen["next"] =
      continued === undefined
        ? undefined
        : (): ReturnType<typeof settle> => (following ??= settle(continued()));
    function accepted(
      value: Omit<IPickUpStanceChosen, "next">,
    ): IAutoMovieResult.ISuccess<IPickUpStanceChosen, IAutoMovieMotionError> {
      const offered: IPickUpStanceChosen =
        next === undefined ? value : { ...value, next };
      return warnings.length === 0
        ? { success: true, value: offered }
        : { success: true, value: offered, warnings };
    }
    const lowered: IPickUpPostureStance | null = chosen.stance;
    const found: IPickUpSearchSearched = chosen.tested ?? seek(lowered!, chosen.before);

    // Where the lift is still out of reach of every freedom of the body, the
    // step is taken for the grasp and the lift together.
    const before: IPickUpSearchSearched = chosen.before;
    function step(
      previous: IPickUpSearchSearched,
      lifted?: IAutoMovieVector3,
    ): Omit<IPickUpStanceChosen, "raise" | "next"> | null {
      const stepped: IPickUpPostureStance | null = pickUpAdjustStepped(
        context,
        side,
        before.chosen.wrist.point,
        before.stance,
        lifted,
      );
      return stepped === null
        ? null
        : {
            lowered: stepped,
            found: seek(stepped, previous),
          };
    }
    if (lift <= 0) return accepted({ found, lowered, raise: PICK_UP_LIFT_ARM });
    /**
     * The lifted wrist goal after the load phase's travel.
     */
    function place(searched: IPickUpSearchSearched): IAutoMovieVector3 {
      const { point } = searched.chosen.wrist;
      const raised: IAutoMovieVector3 = { ...point, y: point.y + lift };
      return carried === undefined
        ? raised
        : AutoMovieCoreVector3.add(raised, carried);
    }
    const raise: IPickUpLiftRaise | null = pickUpLiftRaise(
      context,
      side,
      place(found),
      lift,
      lowered,
      found.stance.posture,
    );
    // A stance that already sets a foot takes no second step: one
    // adjustment step is all a reach takes before it is a walk.
    if (raise !== null || !standing || before.stance.step !== undefined)
      return accepted({ found, lowered, raise: raise ?? PICK_UP_LIFT_ARM });

    // The step and the grasp hang on each other: the stepped body may take
    // the grip from another side, whose lifted place lies elsewhere. The
    // step is solved again for the grasp the stepped body takes, until it
    // takes one already stepped for.
    const tried: IPickUpSearchSearched[] = [];
    let last: Omit<IPickUpStanceChosen, "raise" | "next"> | null = null;
    let source: IPickUpSearchSearched = before;
    while (
      !tried.some(
        (seen: IPickUpSearchSearched): boolean =>
          seen.chosen.turn === source.chosen.turn &&
          seen.chosen.tilt === source.chosen.tilt,
      )
    ) {
      tried.push(source);
      const whole: Omit<IPickUpStanceChosen, "raise" | "next"> | null = step(
        last?.found ?? found,
        place(source),
      );
      if (whole === null) break;
      const carried: IPickUpLiftRaise | null = pickUpLiftRaise(
        context,
        side,
        place(whole.found),
        lift,
        whole.lowered,
        whole.found.stance.posture,
      );
      if (carried !== null) return accepted({ ...whole, raise: carried });
      last = whole;
      source = whole.found;
    }
    return accepted({ ...(last ?? { found, lowered }), raise: PICK_UP_LIFT_ARM });
  }
}
