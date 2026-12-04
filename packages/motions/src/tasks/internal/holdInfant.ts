import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionKey,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanHoldInfant,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../internal/arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareAlignHumanHandSurface,
} from "../../internal/hand-kinematics/prepareAlignHumanHandSurface";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { holdInfantBasis } from "../../internal/tasks/holdInfantBasis";
import { holdInfantCrook } from "./holdInfantCrook";
import { holdInfantEvents } from "../../internal/tasks/holdInfantEvents";
import { prepareHoldInfantCrook } from "./prepareHoldInfantCrook";
import { prepareHoldInfantSway } from "../../internal/tasks/prepareHoldInfantSway";

/*
 * Hold a taken-up infant (`IAutoMovieMotionHumanHoldInfant`). The infant is
 * rigid in the holding hand from its pick-up (`motionHumanHeld`), so
 * each hold is a world pose of the infant in the body's frame, read from the
 * body where it entered, and the holding hand follows from it. In the cradle
 * and the feed the infant lies across the front, face up, along the holding
 * forearm: the arm is laid from the shoulder by its own lengths (the upper arm
 * forward of the trunk, the forearm across the front rising to the elbow), the
 * infant's seat in the hand and its nape at the elbow's crook, so the forearm
 * carries the head and the hold stays within the arm's reach; in the cradle the
 * other hand lies over its front, opposite its back, in the feed it holds the
 * bottle's teat at the infant's mouth with the base above, tilted so the milk
 * runs down. In the shoulder hold the infant stands against the chest, its head
 * by the holding side's shoulder, and the other palm pats its back `pats` times
 * a second, lifting off between. A rocking sways the infant sideways. Both arms
 * are one trajectory (`trajectoryArmGoal`), the two hands on the infant its grasp.
 *
 * Events: `held` once the hold is taken, `pat<k>` at each pat, `relax`.
 *
 * Not yet: carrying while walking (the hold as an overlay on a walk) and a
 * handover, which `handOver` owns.
 */
export namespace holdInfant {
  /*
   * The action's key.
   */
  export const name: AutoMovieMotionHumanActionKey = "holdInfant";

  /*
   * The hold may be left at its end.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /*
   * Plan the hold.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHoldInfant.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const { body, entry, params } = context;
    const seconds: number = params.hold ?? 4;
    AutoMovieMotionHumanRefusal.Bound.within("hold", seconds, 0.5, 600);
    const side: AutoMovieHumanSide =
      params.hand ??
      (entry.holds.left === params.prop && entry.holds.right !== params.prop
        ? "left"
        : "right");
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const yaw: number = entry.posture.yaw;
    const axes: ReturnType<typeof prepareHumanFramePoint> =
      prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw });
    const forward: IAutoMovieVector3 = axes({ x: 0, y: 0, z: 1 });
    const toward: IAutoMovieVector3 = axes({
      x: side === "left" ? 1 : -1,
      y: 0,
      z: 0,
    });
    const infant: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      params.prop,
    );
    const bottle: IAutoMovieMotionHumanHeld.IHeld | undefined =
      params.kind === "feed"
        ? params.bottle === undefined
          ? refuse("feed", "a feed holds a bottle in the other hand")
          : motionHumanHeld(context, other, params.bottle)
        : undefined;
    function site(
      held: IAutoMovieMotionHumanHeld.IHeld,
      id: string,
    ): IAutoMovieVector3 {
      return (
        held.affordances.find((a): boolean => a.id === id)?.frame.translation ??
        refuse(id, `${held.prop} declares no ${id}`)
      );
    }
    const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
      "chest",
      side === "left" ? "leftUpperArm" : "rightUpperArm",
    ])(entry.pose);
    const chest: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.chest]!.worldPosition;
    const shoulder: IAutoMovieVector3 =
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!.worldPosition;
    const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      body,
      side,
      "grip",
    )();

    // In the cradle and the feed the holding arm carries the infant: the
    // upper arm hangs forward of the trunk, the forearm runs across the
    // front rising to the elbow, the infant's seat is in the hand and its
    // body lies along the forearm, so its nape comes to the elbow's crook.
    // The elbow and the wrist are the arm's own lengths from the shoulder,
    // so the hold, and the rock about it, stay within the arm's reach.
    const crook: holdInfantCrook.ICrook | undefined =
      params.kind === "shoulder"
        ? undefined
        : prepareHoldInfantCrook(body, side, params.kind)(
            shoulder,
            forward,
            toward,
          );
    const face: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.add(
        UP,
        AutoMovieEngineVector3.scale(forward, -0.25),
      ),
    );
    // The infant's pose in the hold: its seat's place, its body's line
    // (seat to head) and its face's facing.
    const pose: IInfantPose =
      crook === undefined
        ? {
            seat: AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.add(
                chest,
                AutoMovieEngineVector3.scale(forward, 0.12),
              ),
              AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.scale(UP, -0.22),
                AutoMovieEngineVector3.scale(toward, 0.08),
              ),
            ),
            line: UP,
            face: AutoMovieEngineVector3.scale(forward, -1),
          }
        : ((): IInfantPose => {
            const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(crook.elbow, crook.wrist),
            );
            // The infant's origin that puts the gripping hand's wrist at the
            // arm's wrist.
            const hand: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.multiply(
                holdInfantBasis(line, face),
                AutoMovieEngineQuaternion.inverse(infant.frame.rotation),
              );
            return {
              seat: AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.add(
                  crook.wrist,
                  AutoMovieEngineQuaternion.rotateVector(hand, grip.point),
                ),
                AutoMovieEngineQuaternion.rotateVector(
                  hand,
                  infant.frame.position,
                ),
              ),
              line,
              face,
            };
          })();
    const sway: ReturnType<typeof prepareHoldInfantSway> =
      prepareHoldInfantSway(params.rock, toward, SETTLE);
    // The infant's turn in the hold never changes; only its place sways.
    const rotation: IAutoMovieQuaternion = holdInfantBasis(
      pose.line,
      pose.face,
    );
    function placed(t: number): IAutoMovieRigidTransform {
      return {
        position: AutoMovieEngineVector3.add(pose.seat, sway(t)),
        rotation,
      };
    }

    const duration: number = SETTLE + seconds;
    const rate: number = params.pats ?? 1.5;
    const events: IAutoMovieMotionEvent[] = holdInfantEvents(
      SETTLE,
      duration,
      rate,
      params.kind === "shoulder",
    );

    // The infant's front, opposite its back across its body's line, which
    // the bundle centres.
    const back: IAutoMovieVector3 = site(infant, "back");
    const front: IAutoMovieVector3 = { ...back, z: -back.z };
    // The holding hand carries the infant as it was taken up.
    const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rotation,
      AutoMovieEngineQuaternion.inverse(infant.frame.rotation),
    );
    const seatOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      infant.frame.position,
    );
    const gripOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      grip.point,
    );
    // The posture at a time inside the hold.
    function posture(t: number): IAutoMovieMotionHumanPosture {
      const frame: IAutoMovieRigidTransform = placed(t);
      const socket: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        frame.position,
        seatOffset,
      );
      const holding: IAutoMovieHumanLimbGoal = {
        point: AutoMovieEngineVector3.subtract(socket, gripOffset),
        rotation: hand,
        contact: grip.point,
        ...(crook === undefined
          ? {
              bend: AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.prepareLerp(socket, shoulder)(0.5),
                {
                  x: 0,
                  y: -0.15,
                  z: 0,
                },
              ),
            }
          : { bend: AutoMovieEngineVector3.add(crook.elbow, sway(t)) }),
      };
      const reaching: IAutoMovieHumanLimbGoal = reachOther(frame.position, t);
      return {
        ...entry.posture,
        limbs:
          side === "left"
            ? {
                ...entry.posture.limbs,
                leftArm: holding,
                rightArm: reaching,
              }
            : {
                ...entry.posture.limbs,
                rightArm: holding,
                leftArm: reaching,
              },
      };
    }
    const plan: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events,
      contacts: [],
      // Read clamped to the hold.
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const clamped: number = Math.max(0, Math.min(duration, t));
        return posture(clamped);
      },
    };
    // The sites the other hand reaches, turned with the infant, and that hand's
    // goal prepared for the infant's place: the bottle's teat at the mouth, a
    // palm patting the back, or a palm over the front. They are read here, just
    // before `trajectoryArmGoal` first reads the plan for a posture, where the
    // old text read them in that posture: a site the infant or the bottle
    // lacks refuses after every check of this plan, and before only those of
    // `trajectoryArmGoal` itself.
    const reachOther: (position: IAutoMovieVector3, t: number) => IAutoMovieHumanLimbGoal =
      bottle !== undefined
        ? ((): ((position: IAutoMovieVector3) => IAutoMovieHumanLimbGoal) => {
            const mouth: IAutoMovieVector3 =
              AutoMovieEngineQuaternion.rotateVector(
                rotation,
                site(infant, "mouth"),
              );
            const reachTeat: ReturnType<typeof prepareTeat> = prepareTeat(
              body,
              other,
              bottle,
              rotation,
            );
            return (position: IAutoMovieVector3): IAutoMovieHumanLimbGoal =>
              reachTeat(AutoMovieEngineVector3.add(position, mouth));
          })()
        : crook === undefined
          ? ((): ((position: IAutoMovieVector3, t: number) => IAutoMovieHumanLimbGoal) => {
              const onBack: IAutoMovieVector3 =
                AutoMovieEngineQuaternion.rotateVector(
                  rotation,
                  site(infant, "back"),
                );
              const pat: ReturnType<typeof preparePalm> = preparePalm(
                body,
                other,
                AutoMovieEngineQuaternion.rotateVector(rotation, {
                  x: 0,
                  y: 0,
                  z: -1,
                }),
                UP,
              );
              return (position: IAutoMovieVector3, t: number): IAutoMovieHumanLimbGoal =>
                pat(
                  AutoMovieEngineVector3.add(position, onBack),
                  PAT *
                    (0.5 -
                      0.5 *
                        Math.cos(2 * Math.PI * rate * Math.max(0, t - SETTLE))),
                );
            })()
          : // The cradle's back lies on the holding forearm, so the other
            // palm lies over the infant's front, opposite its back, the
            // fingers toward its head.
            ((): ((position: IAutoMovieVector3) => IAutoMovieHumanLimbGoal) => {
              const onFront: IAutoMovieVector3 =
                AutoMovieEngineQuaternion.rotateVector(rotation, front);
              const lay: ReturnType<typeof preparePalm> = preparePalm(
                body,
                other,
                AutoMovieEngineQuaternion.rotateVector(rotation, {
                  x: 0,
                  y: 0,
                  z: 1,
                }),
                AutoMovieEngineQuaternion.rotateVector(rotation, {
                  x: 0,
                  y: 1,
                  z: 0,
                }),
              );
              return (position: IAutoMovieVector3): IAutoMovieHumanLimbGoal =>
                lay(AutoMovieEngineVector3.add(position, onFront), 0);
            })();
    return trajectoryArmGoal({
      context,
      plan,
      side,
      rest: prepareHumanArmAnglesAngles(side)(entry.pose),
      ...(bottle === undefined ? { grasp: ["hand"] as const } : {}),
      with: [
        {
          side: other,
          rest: prepareHumanArmAnglesAngles(other)(entry.pose),
          ...(bottle === undefined ? { grasp: ["hand"] as const } : {}),
        },
      ],
      span: { start: 0, ready: SETTLE, relax: duration, end: duration },
    });
  }

  /*
   * An infant's pose in a hold.
   */
  interface IInfantPose {
    /*
     * The seat's place, world metres.
     */
    seat: IAutoMovieVector3;

    /*
     * The unit line from the seat to the head.
     */
    line: IAutoMovieVector3;

    /*
     * The unit way the face faces.
     */
    face: IAutoMovieVector3;
  }

  /*
   * A palm laid on a site facing `normal`, its fingers toward `forward`, off it
   * by `lift`.
   */
  function preparePalm(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
    normal: IAutoMovieVector3,
    forward: IAutoMovieVector3,
  ): (point: IAutoMovieVector3, lift: number) => IAutoMovieHumanLimbGoal {
    const frame: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      body,
      side,
      "palm",
    )();
    const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface(frame)({
      normal: AutoMovieEngineVector3.scale(normal, -1),
      forward,
    });
    const palmOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      frame.point,
    );
    return (point: IAutoMovieVector3, lift: number): IAutoMovieHumanLimbGoal => {
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineVector3.scale(normal, lift),
      );
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at,
        palmOffset,
      );
      return {
        point: wrist,
        rotation,
        contact: frame.point,
        bend: AutoMovieEngineVector3.add(wrist, { x: 0, y: -0.2, z: 0 }),
      };
    };
  }

  /*
   * The bottle's teat at the mouth, its base above toward the feet, from the
   * other hand.
   */
  function prepareTeat(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
    bottle: IAutoMovieMotionHumanHeld.IHeld,
    infant: IAutoMovieQuaternion,
  ): (mouth: IAutoMovieVector3) => IAutoMovieHumanLimbGoal {
    const tip: IAutoMovieVector3 =
      bottle.affordances.find((a): boolean => a.id === "teat")?.frame
        .translation ?? refuse("bottle", `${bottle.prop} declares no teat`);
    // The bottle's line from its base to its teat points into the mouth,
    // from above the face and toward the feet.
    const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.add(
        AutoMovieEngineQuaternion.rotateVector(infant, {
          x: 0,
          y: 0,
          z: -0.8,
        }),
        AutoMovieEngineQuaternion.rotateVector(infant, {
          x: 0,
          y: 0.6,
          z: 0,
        }),
      ),
    );
    const rotation: IAutoMovieQuaternion = holdInfantBasis(down, UP);
    const tipOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      tip,
    );
    const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      rotation,
      AutoMovieEngineQuaternion.inverse(bottle.frame.rotation),
    );
    const baseOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      bottle.frame.position,
    );
    const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      body,
      side,
      "grip",
    )();
    const gripOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      hand,
      grip.point,
    );
    return (mouth: IAutoMovieVector3): IAutoMovieHumanLimbGoal => {
      const position: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        mouth,
        tipOffset,
      );
      const socket: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        position,
        baseOffset,
      );
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        socket,
        gripOffset,
      );
      return {
        point: wrist,
        rotation: hand,
        contact: grip.point,
        bend: AutoMovieEngineVector3.add(wrist, { x: 0, y: -0.2, z: 0 }),
      };
    };
  }

  /*
   * A refusal for a missing input or site.
   */
  function refuse(axis: string, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis,
      value: null,
      reason,
      fix: "give the hold the props and sites it reads",
    });
  }
}

/*
 * Seconds the arms take to bring the infant into the hold: provisional, an
 * unhurried careful move.
 */
const SETTLE: number = 1;

/*
 * The world up.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * How far a back pat lifts the palm off the back between pats, metres:
 * provisional.
 */
const PAT: number = 0.03;
