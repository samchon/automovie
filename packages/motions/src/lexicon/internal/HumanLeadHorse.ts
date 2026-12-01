import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLeadHorse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanMountRider } from "./HumanMountRider";
import { HumanRideHands } from "./HumanRideHands";
import type { IHumanRideHandsHands } from "./IHumanRideHandsHands";
import { admitLeadReach } from "./admitLeadReach";
import { humanRideGripTiming } from "./humanRideGripTiming";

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
    duration: seconds,
    transition,
  } = context.params;
  if (transition <= 0 || 2 * transition >= seconds)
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
  if (rope?.kind !== "rein" || rope.symmetry !== "round" || rope.aperture! <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "point",
      value: point,
      feasible: null,
      reason: `${on}.${point} does not describe a round lead with an actual aperture`,
      fix: "Name the horse's actual lead affordance.",
    });
  const base: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.under(
    context,
    seconds,
  );
  const first: IAutoMovieRigidTransform = support.frame(context.start);
  const { gripsAt, closures }: IHumanRideHandsHands = HumanRideHands(
    {
      ...context,
      params: { on, duration: seconds, hands: { [side]: point } },
    },
    on,
    support,
    base.posture(0),
    first,
    transition,
  );
  const channels = [`${side}Arm`, `${side}Hand`] as const;
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const requested: ReadonlySet<AutoMovieHumanoidBone> = new Set([wrist]);
  const timing: humanRideGripTiming.ITiming = humanRideGripTiming(
    transition,
    seconds,
  );
  const onShare: number = timing.on;
  const offShare: number = timing.off;
  // The law's goal: the hand on the lead where the horse has it at every
  // second, the fingers closing and opening over the transitions.
  const goals: IAutoMovieMotionHumanActionPlan = {
    duration: seconds,
    channels,
    enteredChannels: channels,
    hands: [side],
    events: [
      { name: "leadOn", share: onShare },
      { name: "leadOff", share: offShare },
    ],
    contacts: [
      {
        part: `${side}Hand`,
        kind: "grip",
        from: onShare,
        to: offShare,
        support: { kind: "prop", subject: on },
      },
    ],
    posture(
      at,
      _channels,
      resolution,
      projection,
    ): IAutoMovieMotionHumanPosture {
      const time: number = Math.max(0, Math.min(seconds, at));
      const torso: IAutoMovieMotionHumanPosture = base.posture(
        time,
        undefined,
        resolution,
        projection,
      );
      const share: number = timing.closure(time);
      const film: number = context.start + time;
      const grip: HumanRideHands.IMaterialGrip = gripsAt(
        film,
        support.frame(film),
      )[side]!;
      const hand: ReturnType<typeof HumanMountRider.hold> =
        HumanMountRider.hold(
          context.body,
          side,
          torso,
          grip,
          1,
          closures[side] ?? {},
          resolution,
          projection,
        );
      const fingers: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const [bone, closed] of Object.entries(hand.fingers)) {
        if (closed === undefined) continue;
        const open: readonly [number, number, number] = torso.joints[
          bone as AutoMovieHumanoidBone
        ] ?? [0, 0, 0];
        fingers[bone as AutoMovieHumanoidBone] = [
          open[0] + (closed[0] - open[0]) * share,
          open[1] + (closed[1] - open[1]) * share,
          open[2] + (closed[2] - open[2]) * share,
        ];
      }
      const shown: IAutoMovieMotionHumanPosture = {
        ...torso,
        limbs: { ...torso.limbs, [`${side}Arm`]: hand.arm },
        joints: { ...torso.joints, ...fingers },
      };
      if (share === 1) {
        const read: ReturnType<typeof prepareHumanPoseResolution> =
          prepareHumanPoseResolution(resolution);
        const pose: ReturnType<typeof resolveHumanPosture.seeded> =
          resolveHumanPosture.seeded(
            context.body,
            shown,
            undefined,
            undefined,
            read,
            requested,
            projection,
          );
        const actual: IAutoMovieResolvedBone = poseBones(
          context.body,
          pose.pose,
          read(),
          requested,
        ).get(wrist)!;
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
      relax: seconds - transition,
      end: seconds,
    },
  });
}
