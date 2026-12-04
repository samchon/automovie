import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLeadHorse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanBaseUnder } from "../../../compose/internal/humanBaseUnder";
import { trajectoryArmGoal } from "../../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanMountRiderHold } from "../mount-transfers/HumanMountRider";
import { HumanRideHands, type IHumanRideHandsMaterialGrip } from "../riding/HumanRideHands";
import type { IHumanRideHandsHands } from "../riding/IHumanRideHandsHands";
import { admitLeadReach } from "./admitLeadReach";
import { type IHumanRideGripTimingTiming } from "../riding/humanRideGripTiming";
import { prepareHumanRideGripTiming } from "../riding/prepareHumanRideGripTiming";

/*
 * Keep one handler's hand on the horse's actual moving lead frame.
 *
 * The base action owns steps and the lead remains on the posed horse. The
 * overlay acquires the rope and releases it over equal authored intervals.
 */
export const HumanLeadHorse: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLeadHorse> =
  {
    name: "leadHorse",
    overlay: true,
    interrupts: {},
    plan: planHumanLeadHorse,
  };

/*
 * Fit and verify the displayed hand against one actual moving lead.
 */
function planHumanLeadHorse(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLeadHorse>,
): IAutoMovieMotionHumanActionPlan {
  const {
    on,
    hand: side,
    point = "lead",
    duration,
    transition,
  } = context.params;
  if (transition <= 0 || 2 * transition >= duration)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transition",
      value: transition,
      feasible: null,
      reason: "a lead needs positive acquire, hold and release intervals",
      fix: "Give a transition shorter than half the total seconds.",
    });
  if (context.carrier === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "carrier",
      value: context.entry.base.kind,
      feasible: null,
      reason: "the lead overlay needs a carrier that owns the handler's steps",
      fix: "Put leadHorse over an authored walk that yields the requested arm and hand.",
    });
  const support: IAutoMovieMotionHumanPropReader = context.prop(on);
  const rope: IAutoMovieAffordance | undefined = support.prop.affordances?.find(
    (contact: IAutoMovieAffordance): boolean => contact.id === point,
  );
  if (rope?.kind !== "rein" || rope.symmetry !== "round" || (rope.aperture ?? 0) <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: point,
      feasible: null,
      reason: `${on}.${point} does not describe a round lead with an actual aperture`,
      fix: "Name the horse's actual lead affordance.",
    });
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    duration,
  );
  const first: IAutoMovieRigidTransform = support.frame(context.offset);
  const { gripsAt, closures }: IHumanRideHandsHands = HumanRideHands(
    {
      ...context,
      params: {
        on,
        duration,
        hands: side === "left" ? { left: point } : { right: point },
      },
    },
    on,
    support,
    base.posture(0),
    first,
    transition,
  );
  const channels = [`${side}Arm`, `${side}Hand`] as const;
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const requested: readonly AutoMovieHumanoidBone[] = [wrist];
  const timing: IHumanRideGripTimingTiming = prepareHumanRideGripTiming(
    transition,
    duration,
  );
  const holdHand: ReturnType<typeof prepareHumanMountRiderHold> =
    prepareHumanMountRiderHold(context.body, side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body, requested);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    requested,
  );
  const onShare: number = timing.on;
  const offShare: number = timing.off;
  // The law's goal: the hand on the lead where the horse has it at every
  // second, the fingers closing and opening over the transitions.
  const goals: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    channels,
    enteredChannels: channels,
    hands: [side],
    events: [
      { name: "leadOn", time: onShare * duration },
      { name: "leadOff", time: offShare * duration },
    ],
    contacts: [
      {
        part: `${side}Hand`,
        kind: "grip",
        start: onShare,
        end: offShare,
        support: { kind: "prop", subject: on },
      },
    ],
    posture(t, projection, evaluation): IAutoMovieMotionHumanPosture {
      const clamped: number = Math.max(0, Math.min(duration, t));
      const torso: IAutoMovieMotionHumanPosture = base.posture(
        clamped,
        projection,
        evaluation,
      );
      const weight: number = timing.closure(clamped);
      const film: number = context.offset + clamped;
      const grip: IHumanRideHandsMaterialGrip = gripsAt(
        film,
        support.frame(film),
      )[side]!;
      const hand: ReturnType<ReturnType<typeof prepareHumanMountRiderHold>> =
        holdHand(
          torso,
          grip,
          1,
          (side === "left" ? closures.left : closures.right) ?? {},
        );
      const fingers: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const [bone, closed] of Object.entries(hand.fingers)) {
        if (closed === undefined) continue;
        const open: readonly [number, number, number] = torso.joints[
          bone as AutoMovieHumanoidBone
        ] ?? [0, 0, 0];
        fingers[bone as AutoMovieHumanoidBone] = [
          open[0] + (closed[0] - open[0]) * weight,
          open[1] + (closed[1] - open[1]) * weight,
          open[2] + (closed[2] - open[2]) * weight,
        ];
      }
      const shown: IAutoMovieMotionHumanPosture = {
        ...torso,
        limbs:
          side === "left"
            ? { ...torso.limbs, leftArm: hand.arm }
            : { ...torso.limbs, rightArm: hand.arm },
        joints: { ...torso.joints, ...fingers },
      };
      if (weight === 1) {
        const pose: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
          resolve(shown);
        const actual: IAutoMovieResolvedBone =
          posed(pose.pose)[AutoMovieEngineBoneIndex[wrist]]!;
        admitLeadReach(actual, hand.arm.contact, grip, {
          side,
          subject: on,
          point,
          film,
        });
      }
      return shown;
    },
  };

  // The arm reaches, holds and lets go on one planned trajectory, following
  // the lead as the horse moves it without changing branch.
  return trajectoryArmGoal({
    context,
    plan: goals,
    side,
    span: {
      start: 0,
      ready: transition,
      relax: duration - transition,
      end: duration,
    },
  });
}
