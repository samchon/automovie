import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanEffectorWorn,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareHumanHandAlignment,
} from "../../posture/internal/prepareHumanHandAlignment";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HUMAN_REACH_AHEAD } from "./HUMAN_REACH_AHEAD";
import { HUMAN_REACH_UP } from "./HUMAN_REACH_UP";
import type { HumanReachTrajectoryRead } from "../../compose/internal/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "./IHumanReachTrajectoryGoal";
import { humanReachTrajectoryOwn } from "./humanReachTrajectoryOwn";
import { prepareFoldHumanReach } from "./prepareFoldHumanReach";
import { prepareFreeHumanReach } from "../../compose/internal/prepareFreeHumanReach";
import { prepareHumanArmTargetGoal } from "../../compose/internal/prepareHumanArmTargetGoal";
import { prepareHumanReachEffectorFrame } from "./prepareHumanReachEffectorFrame";

/*
 * The trajectory of a limb's goal stages, the solver behind
 * `AutoMovieMotionHumanReach`: each effector goal read as the end joint's limb
 * goal at a second, and the stages joined into one goal over the action.
 *
 * A goal's effector frame is the target frame, composed with the goal's
 * offset, turned half a turn about its +Z for a `contact` alignment so the
 * effector's outward +Y faces into the target's +Y and its forward +Z stays the
 * target's. A hand surface's rest normal and forward are turned onto that
 * frame's +Y and +Z (`HumanHand.align`), and the wrist placed so the surface
 * lies on the frame's origin; a held prop's point puts the holding hand where
 * its custody offset at the entry carries the point onto the frame; a foot
 * point does the same with its sole socket for the ankle. Each stage is held
 * from its arrival to its leave, and consecutive stages are joined by the
 * minimum-jerk blend of their limb goals (Flash and Hogan 1985), so the end
 * joint arrives and leaves every held goal at rest and the rate matches at
 * each join.
 */

/*
 * An arm goal's read: the wrist goal that puts the hand surface or the held
 * prop's point on the effector frame. With no elbow named, the elbow takes
 * the place of least strain (`IAutoMovieHumanLimbGoal.elbow`), the hanging
 * arm's hint standing in where none is legal.
 * Parameter context: The occurrence's context.
 * Parameter props: The goal and its reading.
 * Returns: The read.
 * Refuses with `parameter` (axis `goal.effector`) for an effector an arm
 * does not carry, and with `affordance` (axis `goal.effector.prop`) for a
 * held prop the arm's hand does not hold at the entry.
 */
export function prepareHumanReachTrajectoryArm(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): HumanReachTrajectoryRead {
  const effector: IAutoMovieMotionHumanEffector = props.goal.effector;
  const frame: ReturnType<typeof prepareHumanReachEffectorFrame> =
    prepareHumanReachEffectorFrame(context, props);
  const hint: ReturnType<typeof prepareHint> = prepareHint(context, props);
  if (effector.type === "hand") {
    const armGoal: ReturnType<typeof prepareArmGoal> = prepareArmGoal(
      context,
      props,
    );
    const surface: IAutoMovieMotionHumanHand.Surface =
      effector.surface ?? "palm";
    const rest: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      context.body,
      props.side,
      surface,
      props.shape,
    )();
    // Like Godot's TwoBoneIK3D::_init_joints, bind the fixed rig geometry
    // separately from the current target frame.
    const align: (
      world: Pick<IAutoMovieMotionHumanHand.IFrame, "normal" | "forward">,
    ) => IAutoMovieQuaternion = prepareHumanHandAlignment(rest);
    const offset: Readonly<IAutoMovieVector3> = Object.freeze({
      ...rest.point,
    });
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      const at: IAutoMovieRigidTransform = frame(posture, t);
      const rotation: IAutoMovieQuaternion = align({
        normal: AutoMovieEngineQuaternion.rotateVector(
          at.rotation,
          HUMAN_REACH_UP,
        ),
        forward: AutoMovieEngineQuaternion.rotateVector(
          at.rotation,
          HUMAN_REACH_AHEAD,
        ),
      });
      return armGoal(posture, t, {
        surface,
        shape: props.shape,
        point: at.position,
        rotation,
        bend: hint(posture, t),
        offset,
      });
    };
  }
  if (effector.type === "held" || effector.type === "worn") {
    const offset: IAutoMovieRigidTransform = held(
      context,
      props.side,
      effector,
    );
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      offset.rotation,
    );
    const line: IAutoMovieVector3 | undefined =
      effector.type === "held" && effector.axis !== undefined
        ? heldLine(context, props.side, effector.prop, effector.axis)
        : undefined;
    const armGoal: ReturnType<typeof prepareArmGoal> = prepareArmGoal(
      context,
      props,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      const at: IAutoMovieRigidTransform = frame(posture, t);
      // The hand's world turn that lays the held point's frame on the
      // effector frame: the frame less the point's turn in the hand.
      const whole: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(at.rotation, inverse),
      );
      // With a held line, only the line is laid on the frame's +Z: the
      // whole frame's turn, corrected by the least turn that brings the
      // line onto +Z, the turn about the line left to the goal's freedom.
      const rotation: IAutoMovieQuaternion =
        line === undefined
          ? whole
          : AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                onto(
                  AutoMovieEngineQuaternion.rotateVector(whole, line),
                  AutoMovieEngineQuaternion.rotateVector(
                    at.rotation,
                    HUMAN_REACH_AHEAD,
                  ),
                  AutoMovieEngineQuaternion.rotateVector(
                    at.rotation,
                    HUMAN_REACH_UP,
                  ),
                ),
                whole,
              ),
            );
      return armGoal(posture, t, {
        surface: "wrist",
        shape: props.shape,
        point: at.position,
        rotation,
        bend: hint(posture, t),
        offset: offset.position,
      });
    };
  }
  if (effector.type === "elbow" || effector.type === "forearm") {
    const folded = prepareFoldHumanReach(
      context,
      props,
      "arm",
      effector.type === "forearm" ? (effector.at ?? 0.5) : 0,
      frame,
      hint,
    );
    props.uses.push(...folded.uses);
    return folded.read;
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "goal.effector",
    value: effector.type,
    feasible: {
      kind: "alternatives",
      values: ["hand", "held", "worn", "elbow", "forearm"],
    },
    reason: `an arm's reach puts a hand surface, a held or worn prop's point, the elbow or the forearm on its goal, not the ${effector.type}`,
    fix: "name a hand surface, a held prop's point, the elbow or the forearm as the effector",
  });
}

/*
 * An arm's limb goal from its hand target: the wrist placed for the surface,
 * the elbow by its rule (the least strain where the law names none; a level
 * upper arm or forearm placed by the bend law for the goal's wrist), and the
 * goal's freedom.
 */
function prepareArmGoal(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
) => IAutoMovieHumanLimbGoal {
  const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(context.body, props.side);
  const own: { restsOwn?: IAutoMovieHumanLimbGoal.OwnRests } = rested(
    context,
    props,
  );
  const free = prepareFreeHumanReach(context, props);
  const rule: IAutoMovieMotionHumanReach.IElbow["type"] | undefined =
    props.bend?.type;
  if (rule === "level" || rule === "forearmLevel") {
    const bend: ReturnType<typeof AutoMovieMotionHumanBend.prepareLevel> = (
      rule === "level"
        ? AutoMovieMotionHumanBend.prepareLevel
        : AutoMovieMotionHumanBend.prepareForearmLevel
    )({ body: context.body, side: props.side });
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
    ): IAutoMovieHumanLimbGoal => {
      const goal: IAutoMovieHumanLimbGoal = goalOf(target);
      return {
        ...goal,
        bend: bend({
          posture,
          point: goal.point,
          ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
        }),
        elbow: "placed",
        ...own,
        ...free(t, target.point, target.rotation),
      };
    };
  }
  const elbow: Pick<IAutoMovieHumanLimbGoal, "elbow"> =
    rule === undefined || rule === "strain" ? { elbow: "strain" } : {};
  return (
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
    target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
  ): IAutoMovieHumanLimbGoal => ({
    ...goalOf(target),
    ...elbow,
    ...own,
    ...free(t, target.point, target.rotation),
  });
}

/*
 * The performer's own segment a hand goal lays the hand on, declared as its
 * rest (`IAutoMovieHumanLimbGoal.restsOwn`) so the hand's placement on it is
 * not read as a collision; none for any other target.
 */
function rested(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): { restsOwn?: IAutoMovieHumanLimbGoal.OwnRests } {
  const bone: AutoMovieHumanoidBone | undefined = humanReachTrajectoryOwn(
    context,
    props.goal.target,
  );
  return bone === undefined ? {} : { restsOwn: [bone] };
}

/*
 * The elbow's hint at a second: the named preset's place, the pole's origin,
 * or the hanging arm's place for an elbow placed by a rule.
 */
function prepareHint(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
): (posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3 {
  const bend: IAutoMovieMotionHumanReach.IElbow | undefined = props.bend;
  if (bend?.type === "preset")
    return AutoMovieMotionHumanBend.prepareArm(
      context.body,
      props.side,
      bend.preset,
    );
  if (bend?.type === "pole") {
    const pole: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
      context,
      bend.target,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieVector3 =>
      pole((): IAutoMovieMotionHumanPosture => posture).at(t).position;
  }
  return AutoMovieMotionHumanBend.prepareHang(context.body, props.side);
}

/*
 * A held or worn prop's point in the arm's hand frame at the entry: the
 * custody or wear offset composed with the point's frame on the prop, so the
 * hand moves by its inverse. A prop worn on the forearm (a strapped shield)
 * is carried through the hand as the entry's wrist holds it. Refused for a
 * prop the arm's hand does not hold, or the arm's hand or forearm does not
 * wear.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  effector:
    | IAutoMovieMotionHumanEffectorHeld
    | IAutoMovieMotionHumanEffectorWorn,
): IAutoMovieRigidTransform {
  const { left, right } = context.entry.holds;
  if (
    effector.type === "held" &&
    (side === "left" ? left : right) !== effector.prop
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "goal.effector.prop",
      value: effector.prop,
      reason: `the ${side} hand does not hold ${effector.prop} as the action begins, so its point cannot lead the reach`,
      fix: "take hold of the prop with this hand in an earlier action, or reach with the hand that holds it",
    });
  if (effector.type === "worn" && !wears(context, side, effector.prop))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "goal.effector.prop",
      value: effector.prop,
      reason: `${effector.prop} is not worn on the ${side} hand or forearm, so its point cannot lead the ${side} arm's reach`,
      fix: "wear the prop on this arm in an earlier action, or reach with the arm that wears it",
    });
  // The hand as the entry displays it, the pose the prop's displayed frame
  // was carried on: the entry posture leaves out arms a custody displays.
  const bone: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  const shown: IAutoMovieResolvedBone = preparePoseBones(context.body, [bone])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[bone]]!;
  const hand: IAutoMovieRigidTransform = {
    position: shown.worldPosition,
    rotation: shown.worldRotation,
  };
  const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target:
        effector.site === undefined
          ? { type: "root", entity: effector.prop }
          : { type: "site", entity: effector.prop, site: effector.site },
    },
  )(0);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point.position, hand.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, point.rotation),
    ),
  };
}

/*
 * A held prop's line from one site to another, a unit vector in the holding
 * hand's frame at the entry.
 */
function heldLine(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
  axis: IAutoMovieMotionHumanEffector.IAxis,
): IAutoMovieVector3 {
  function site(id: string): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site: id },
    })(0).position;
  }
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target: {
        type: "link",
        link: side === "left" ? "leftHand" : "rightHand",
      },
    },
  )(0);
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.rotation),
      AutoMovieEngineVector3.subtract(site(axis.to), site(axis.from)),
    ),
  );
}

/*
 * The least turn that takes one unit direction onto another; half a turn
 * about the given perpendicular when they are opposed.
 */
function onto(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  perpendicular: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(from, to);
  if (sine <= 1e-12)
    return cosine > 0
      ? AutoMovieEngineQuaternion.identity()
      : AutoMovieEngineQuaternion.prepareAxisAngle(perpendicular)(180);
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(cross, 1 / sine),
  )((Math.atan2(sine, cosine) * 180) / Math.PI);
}

/*
 * Whether the performer wears a prop on an arm's hand or forearm.
 */
function wears(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
): boolean {
  let worn: IAutoMovieMotionHumanProp.IWorn | undefined;
  try {
    worn = context.prop(prop).prop.worn;
  } catch {
    return false;
  }
  return (
    worn !== undefined &&
    worn.subject === context.subject &&
    (side === "left"
      ? worn.bone === "leftHand" || worn.bone === "leftLowerArm"
      : worn.bone === "rightHand" || worn.bone === "rightLowerArm")
  );
}
