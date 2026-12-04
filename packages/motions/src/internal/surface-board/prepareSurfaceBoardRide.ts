import { AutoMovieEngineQuaternion, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanProp,
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";
import { SURFACE_BOARD_HANDLE_AXIS } from "./SURFACE_BOARD_HANDLE_AXIS";
import { SURFACE_BOARD_GRIP_SECONDS } from "./SURFACE_BOARD_GRIP_SECONDS";
import type { ITrajectoryArmGoalArm } from "../../compose/internal/ITrajectoryArmGoalArm";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { prepareStandingLegs } from "../foot-support/prepareStandingLegs";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanMountRiderHold } from "../rider-placement/mount-transfers/HumanMountRider";
import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";

/**
 * Carry a planted two-foot stance on the board's film-clock trajectory.
 *
 * The pose determines which foot leads. The rider enters after acquisition.
 * A named hand reaches an existing local support point in
 * SURFACE_BOARD_GRIP_SECONDS. The board's motion then carries the grip with
 * the deck-local foot plants.
 *
 * Refuse an unsupported foot, a missing handhold or invalid duration.
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC7961430/
 */
export function prepareSurfaceBoardRide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.IBoardRideParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const end: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const sides: readonly ["left", "right"] = ["left", "right"];
  for (const side of sides)
    if (
      !entry.supports.some(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          support.part === `${side}Foot` &&
          (support.kind === "plant" ||
            support.kind === "bear" ||
            support.kind === "pivot") &&
          support.support.kind === "prop" &&
          support.support.subject === params.on,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "on",
        value: params.on,
        feasible: null,
        reason: `board ride needs the ${side} foot on ${params.on} at entry`,
        fix: "place both feet on the named board before riding it",
      });
  const support: IAutoMovieMotionHumanPropReader = context.prop(params.on);
  const grips: IRideGrip[] = sides.flatMap(
    (side: AutoMovieHumanSide): IRideGrip[] => {
      const id: string | undefined = params.hands?.[side];
      if (id === undefined) return [];
      if (!Object.hasOwn(support.prop.points, id))
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: `hands.${side}`,
          value: id,
          feasible: {
            kind: "alternatives",
            values: Object.keys(support.prop.points),
          },
          reason: `${params.on} has no point named ${id}`,
          fix: "name a point of the support the hand holds",
        });
      const placed: IAutoMovieMotionHumanProp.IPlacedPoint = context.prepareAim({
        kind: "prop",
        subject: params.on,
        point: id,
      })(context.offset);
      const affordance: IAutoMovieAffordance | undefined =
        support.prop.affordances?.find(
          (item: IAutoMovieAffordance): boolean => item.id === id,
        );
      const rotation: IAutoMovieQuaternion | undefined =
        affordance === undefined
          ? undefined
          : AutoMovieEngineQuaternion.multiply(
              support.frame(context.offset).rotation,
              affordance.frame.rotation,
            );
      return [
        {
          side,
          grip: {
            point: placed.point,
            normal: placed.normal,
            radius: (affordance?.aperture ?? 0) / 2,
            ...(rotation === undefined
              ? {}
              : {
                  axis: AutoMovieEngineQuaternion.rotateVector(
                    rotation,
                    SURFACE_BOARD_HANDLE_AXIS,
                  ),
                }),
          },
        },
      ];
    },
  );

  const placed: IAutoMovieMotionHumanPosture = entry.posture;
  const knee: IAutoMovieMotionHumanPosture["limbs"] = prepareStandingLegs(body)(
    placed.yaw,
  )(placed.root, {
    left: entry.feet.left.ankle,
    right: entry.feet.right.ankle,
  });
  const posture: IAutoMovieMotionHumanPosture = {
    ...placed,
    limbs: {
      ...placed.limbs,
      leftLeg: { ...knee.leftLeg!, rotation: entry.feet.left.rotation },
      rightLeg: { ...knee.rightLeg!, rotation: entry.feet.right.rotation },
    },
  };
  const contacts: IAutoMovieMotionHumanContactWindow[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
      part: `${side}Foot`,
      kind: "plant",
      start: 0,
      end: 1,
      support: { kind: "ground" },
    }),
  );
  const reach: number = Math.min(SURFACE_BOARD_GRIP_SECONDS, end);
  for (const { side } of grips)
    contacts.push({
      part: `${side}Hand`,
      kind: "grip",
      start: reach / end,
      end: 1,
      support: { kind: "prop", subject: params.on },
    });
  // The law's goals: each hand on its grip as the ride starts, which the
  // support's carry moves with the feet; the arm is laid on one planned
  // trajectory from the entry's arm to it (`trajectoryArmGoal`), so it keeps its
  // branch as it reaches and as the support moves.
  const fromJoints: Readonly<
    Record<string, IAutoMovieMotionHumanPosture["joints"]["hips"]>
  > = posture.joints;
  // Each hand's hold at full closure, solved once from the posture the hands
  // before it left: the hand holds the grip the whole ride, only the closing
  // of its fingers follows the second. A hold at ratio 1 reads the posture's
  // root, heading and trunk and arm joints (`prepareWrist`, `hang`), the
  // finger joints only of the bones its `closed` names (none here), and the
  // free wrist only below ratio 1 (`HumanMountRider.prepareHeld`): no second
  // enters it, and another hand's fingers are not read.
  const holds: IHold[] = [];
  let taken: IAutoMovieMotionHumanPosture = posture;
  for (const { side, grip } of grips) {
    const arm: IAutoMovieMotionHumanMountRider.IHoldResult =
      prepareHumanMountRiderHold(body, side)(taken, grip, 1, {});
    const key: `${AutoMovieHumanSide}Arm` = `${side}Arm`;
    const fingers: IFinger[] = [];
    for (const [bone, closed] of Object.entries(arm.fingers)) {
      if (closed === undefined) continue;
      fingers.push({
        bone,
        open: fromJoints[bone] ?? [0, 0, 0],
        closed,
      });
    }
    holds.push({ key, arm: arm.arm, fingers });
    taken = { ...taken, limbs: { ...taken.limbs, [key]: arm.arm } };
  }
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function holding(t: number): IAutoMovieMotionHumanPosture {
    if (grips.length === 0) return posture;
    const weight: number = share(t / reach);
    let held: IAutoMovieMotionHumanPosture = posture;
    for (const hold of holds) {
      const fingers: Record<
        string,
        IAutoMovieMotionHumanPosture["joints"]["hips"]
      > = {};
      for (const { bone, open, closed } of hold.fingers)
        fingers[bone] = [
          open[0] + (closed[0] - open[0]) * weight,
          open[1] + (closed[1] - open[1]) * weight,
          open[2] + (closed[2] - open[2]) * weight,
        ];
      held = {
        ...held,
        joints: { ...held.joints, ...fingers },
        limbs: { ...held.limbs, [hold.key]: hold.arm },
      };
    }
    return held;
  }
  const carried: IAutoMovieMotionHumanActionPlan = HumanSupportCarry.on(
    context,
    {
      end: end,
      events: [{ name: "ride", time: 0 }],
      contacts,
      physicalWindow: null,
      posture: holding,
    },
    params.on,
  );
  const [first, ...others]: IRideGrip[] = grips;
  if (first === undefined) return carried;
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: reach,
    relax: end,
    end,
  };
  return trajectoryArmGoal({
    context,
    plan: carried,
    side: first.side,
    rest: prepareHumanArmAnglesAngles(first.side)(entry.pose),
    span,
    with: others.map(
      ({ side }: IRideGrip): ITrajectoryArmGoalArm => ({
        side,
        rest: prepareHumanArmAnglesAngles(side)(entry.pose),
      }),
    ),
  });
}

/**
 * One digit of a holding hand: its bone, the angles the posture shows it at and
 * the angles it closes to.
 */
interface IFinger {
  bone: string;
  open: readonly [number, number, number];
  closed: readonly [number, number, number];
}

/**
 * One riding hand's hold: the limb it fills, its arm goal and its digits.
 */
interface IHold {
  key: `${AutoMovieHumanSide}Arm`;
  arm: IAutoMovieHumanLimbGoal;
  fingers: IFinger[];
}

/**
 * One riding hand and where it holds the support as the ride starts.
 */
interface IRideGrip {
  /**
   * The holding hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The held point, its normal and wrapped axis, world, at the ride's start.
   */
  grip: IAutoMovieMotionHumanMountRider.IHoldGrip;
}
