import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareCloseHumanGrip } from "../../compose/internal/closeHumanGrip";
import { HumanHand } from "../../posture/internal/HumanHand";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { HumanMountReach } from "./HumanMountReach";
import { prepareHumanMountRiderFreeHands } from "./HumanMountRiderFreeHands";
import type { HumanRideHands } from "./HumanRideHands";
import { prepareAnkleRidePedalFoot } from "./ankleRidePedalFoot";
import { preparePlaceRideReinPalm } from "./placeRideReinPalm";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * What a seated rider's own body gives to stay on a mount's parts: the ankle
 * that points a foot down to a pedal the leg would not reach, and the trunk
 * that leans forward to a bar the arms would not reach.
 */
export namespace HumanMountRider {
  /*
   * A free wrist as the posture shows it, and the point its elbow bends toward
   * there: the arm goal's own pole, or the elbow the fit placed.
   */
  export interface IFree extends IAutoMovieRigidTransform {
    /*
     * The point the elbow bends toward, world metres; none when the fit did not
     * place the elbow.
     */
    pole?: IAutoMovieVector3;
  }

  /*
   * The knee flexion a pedalling leg keeps at the bottom of the stroke,
   * degrees: the low end of the 25 to 35 a saddle is set for (Bini, Hume and
   * Croft 2011, Sports Med 41:463, as the bicycle archetype cites it; not
   * re-read here, so provisional).
   */
  export const KNEE: number = 25;

  /*
   * The furthest a pedalling foot points down from the pitch it mounted with,
   * degrees (provisional, inside the ankle's 50 of plantar flexion).
   */
  export const ANKLING: number = 35;

  /*
   * The share of the arm's length, shoulder to wrist, a rider's shoulder is
   * brought within of what the hand holds (provisional: the elbows stay a
   * little bent).
   */
  export const ARM: number = 0.9;

  /*
   * The most a rider's spine flexes forward to reach what the hands hold,
   * degrees (provisional, inside the spine's 80 of flexion).
   */
  export const LEAN: number = 60;

  /*
   * A foot goal turned toes-down about its contact until its ankle is within
   * the leg's reach of the hip with the knee `KNEE` bent, no further than
   * `ANKLING`: a cyclist's ankle through the bottom of the stroke.
   * Parameter body: The body.
   * Parameter side: The foot.
   * Parameter goal: The foot's goal on its pedal.
   * Parameter hip: The hip joint, world metres.
   * Parameter level: The rotation a foot whose goal leaves its turn free stands
   * with: level, facing as the body does.
   * Returns: The goal, turned about the ball of the foot where the leg would
   * run short; the goal itself where it reaches.
   */
  export function prepareAnkled(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ) => IAutoMovieHumanLimbGoal {
    return prepareAnkleRidePedalFoot(body, side, KNEE, ANKLING);
  }

  /*
   * How far the wrist's centre lies off the palm's skin, hand lengths: half the
   * hand's thickness (provisional, about 14 mm of a 190 mm hand). The wrist
   * stays this plus the grip's own radius off a held point along its outward
   * normal, so the palm's skin lies on the grip and the fingers wrap it.
   */
  export const PALM: number = 0.075;

  /*
   * How far ahead of the wrist the middle of the palm lies, hand lengths
   * (provisional: the palm is about half the hand and its middle a little short
   * of that).
   */
  export const CENTRE: number = 0.35;

  /*
   * Place the wrist by the grip's displayed palm normal and crossbar.
   */
  export function prepareWrist(
    body: IAutoMovieMotionHumanBody,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
  ) => IWrist {
    const palm: number = PALM * body.measure.hand;
    const behind: number = -CENTRE * body.measure.hand;
    return (
      posture: IAutoMovieMotionHumanPosture,
      grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    ): IWrist => {
      const material: HumanRideHands.IMaterialGrip = grip;
      const across: IAutoMovieVector3 =
        grip.axis === undefined
          ? { x: 0, y: 0, z: 0 }
          : AutoMovieEngineVector3.cross(grip.axis, grip.normal);
      let fingers: IAutoMovieVector3;
      if (AutoMovieEngineVector3.length(across) < 1e-6)
        fingers = forward(posture);
      else {
        const side: number =
          grip.across ??
          (AutoMovieEngineVector3.dot(across, forward(posture)) < 0 ? -1 : 1);
        fingers = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(across),
          side,
        );
      }
      if (material.reinPalm !== undefined)
        return {
          ...preparePlaceRideReinPalm(material.reinPalm)(
            grip,
            fingers,
            material.cross,
          ),
          fingers,
          contact: material.reinPalm.point,
        };
      return {
        point: AutoMovieEngineVector3.add(
          grip.point,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(
              grip.normal,
              (material.palmDepth ?? palm) + (grip.radius ?? 0),
            ),
            AutoMovieEngineVector3.scale(fingers, behind),
          ),
        ),
        fingers,
      };
    };
  }

  /*
   * A hand holding a grip, a rein or a rim: where its wrist goes, how the hand
   * turns and how its fingers close, a share of the way from where the posture
   * shows the hand: its joints, or the arm goal it already gives, so a hand
   * taken from rest leaves the place it rested.
   *
   * An articulated round handle uses the measured depth of the gripping palm.
   * On other supports the wrist stays `PALM` of the hand's length plus the
   * grip's radius (half the width the object states across it; none when it
   * states none) off the point along the point's outward normal and `CENTRE`
   * behind it along the fingers, so the grip lies across the middle of the
   * palm, the palm faces the point, and the fingers lie across the grip's own
   * axis on the side the body faces, so they wrap a bar that runs across the
   * hand; with no axis they point the way the body faces. The fingers close
   * from the relaxed hand to the closure given, which `closed` curls on the
   * support's own colliders.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter posture: The rider's posture at the instant.
   * Parameter grip: The held point and its outward unit normal, world, the unit
   * axis the grip runs along when it has one, its radius, metres, when the
   * object states one, and the side of the axis the fingers lie on (the sign
   * of the axis crossed with the normal) when a hold keeps the side it was
   * taken from; the side the body faces when absent.
   * Parameter ratio: 0 where the joints hold the hand to 1 holding.
   * Parameter closed: The finger joints of the hand closed on the grip; none leaves
   * the fingers as they are.
   * Parameter projection: Optional genuine same-body ROM metadata projector
   * borrowed from this same operation.
   * Returns: The arm's goal and the hand's finger joints.
   */
  export function prepareHold(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    ratio: number,
    closed: IAutoMovieMotionHumanPosture["joints"],
  ) => IAutoMovieMotionHumanMountRider.IHoldResult {
    const hold = prepareHeld(body, side);
    const free = prepareHumanMountRiderFreeHands(
      body,
      side === "left" ? ["leftHand"] : ["rightHand"],
    );
    const hand: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand;
    return (
      posture: IAutoMovieMotionHumanPosture,
      grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
      ratio: number,
      closed: IAutoMovieMotionHumanPosture["joints"],
    ): IAutoMovieMotionHumanMountRider.IHoldResult =>
      hold(posture, grip, ratio, closed, () => free(posture)[hand]!);
  }

  /*
   * Start both acquiring hands from the same unoccupied posture for one query.
   */
  export function prepareTaking(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture, ratio: number) => Taking {
    const left = prepareHeld(body, "left");
    const right = prepareHeld(body, "right");
    const free = prepareHumanMountRiderFreeHands(body, BOTH_HANDS);
    return (posture: IAutoMovieMotionHumanPosture, ratio: number): Taking => {
      // An acquiring hand starts from its free wrist, read once for this query.
      const wrists: readonly (IFree | undefined)[] | undefined =
        ratio < 1 ? free(posture) : undefined;
      return {
        left: (grip, closed) =>
          left(
            posture,
            grip,
            ratio,
            closed,
            (): IFree => wrists![AutoMovieEngineBoneIndex.leftHand]!,
          ),
        right: (grip, closed) =>
          right(
            posture,
            grip,
            ratio,
            closed,
            (): IFree => wrists![AutoMovieEngineBoneIndex.rightHand]!,
          ),
      };
    };
  }

  /*
   * The finger joints of a hand closed on a grip of the support: each digit
   * curled from the relaxed hand until its phalanges meet the handle
   * (`closeHumanGrip`, a power grip), the support's collider nearest the held
   * point, as `HumanGrasp` picks a prop's handle, with the hand where `hold`
   * puts it.
   *
   * The closure is solved once, where the support stands with the rider seated
   * so, and kept: the hand and the grip move together afterwards. First pass:
   * the colliders are the support's at rest under its frame, so a bar that
   * steers within the frame is closed on where it rests.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter posture: The rider's posture holding.
   * Parameter grip: The held point, its normal and its axis, world.
   * Parameter shapes: The support's colliders in its own frame.
   * Parameter frame: The support's world frame.
   * Returns: The closed finger joints, clinical degrees.
   */
  export function prepareClosed(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    shapes: readonly IAutoMoviePhysicalShape[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanPosture["joints"] {
    const hold = prepareHold(body, side);
    const close: ReturnType<typeof prepareCloseHumanGrip> =
      prepareCloseHumanGrip(body, side, "power");
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      side,
      "relaxed",
    );
    const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      side,
      "flat",
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
      frame: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanPosture["joints"] => {
      const arm: IAutoMovieHumanLimbGoal = hold(posture, grip, 1, {}).arm;

      // The handle is the collider nearest the held point, as a grasp takes a mug by its handle and not its body: the fingers close on it, not on the leaf or the frame behind it.
      let handle: IAutoMoviePhysicalShape | undefined;
      let distance: number = Infinity;
      for (const shape of shapes) {
        const candidate: number =
          AutoMovieEnginePhysics.physicalShapeSegmentDistance(
            frame,
            shape,
            grip.point,
            grip.point,
          );
        if (handle === undefined || candidate < distance) {
          handle = shape;
          distance = candidate;
        }
      }
      if (handle === undefined) return {};
      const material: HumanRideHands.IMaterialGrip = grip;
      return close(
        { point: arm.point, rotation: arm.rotation! },
        [{ shape: handle, frame }],
        material.palmDepth === undefined ? relaxed : flat,
      ).joints;
    };
  }

  /*
   * A posture with its spine flexed further forward.
   * Parameter posture: The posture.
   * Parameter degrees: The flexion added, degrees.
   * Returns: The posture leant.
   */
  export function leant(
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
  ): IAutoMovieMotionHumanPosture {
    const spine: readonly [number, number, number] = posture.joints.spine ?? [
      0, 0, 0,
    ];
    return {
      ...posture,
      joints: {
        ...posture.joints,
        spine: [spine[0] + degrees, spine[1], spine[2]],
      },
    };
  }

  /*
   * How far a seated rider leans the trunk forward to reach what the hands
   * hold, the support standing where it does with the rider seated so
   * (`reach`).
   * Parameter body: The body.
   * Parameter seated: The seated posture.
   * Parameter points: What each hand holds, world metres.
   * Returns: Degrees of spine flexion to add; 0 when the arms reach as seated,
   * `LEAN` when they do not even then.
   */
  export function prepareLean(
    body: IAutoMovieMotionHumanBody,
  ): (
    seated: IAutoMovieMotionHumanPosture,
    points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ) => number {
    const reach = HumanMountReach.prepareReach(body);
    return (
      seated: IAutoMovieMotionHumanPosture,
      points: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
    ): number => {
      const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
        (side: AutoMovieHumanSide): boolean => points[side] !== undefined,
      );
      return sides.length === 0 ? 0 : reach(seated, sides)(points);
    };
  }

  /*
   * A held grip requires its free origin only before acquisition finishes.
   */
  function prepareHeld(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    ratio: number,
    closed: IAutoMovieMotionHumanPosture["joints"],
    free: () => IFree,
  ) => IAutoMovieMotionHumanMountRider.IHoldResult {
    const wrist = prepareWrist(body);
    const rotationOf: ReturnType<typeof HumanHand.prepareRotation> =
      HumanHand.prepareRotation(side);
    const hangOf: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
      AutoMovieMotionHumanBend.prepareHang(body, side, 0.2);
    const relaxed: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
      side,
      "relaxed",
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
      grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
      ratio: number,
      closed: IAutoMovieMotionHumanPosture["joints"],
      free: () => IFree,
    ): IAutoMovieMotionHumanMountRider.IHoldResult => {
      const s: number = Math.min(1, Math.max(0, ratio));
      const {
        point: target,
        fingers,
        contact,
        rotation: rein,
      }: IWrist = wrist(posture, grip);
      const turned: IAutoMovieQuaternion =
        rein ??
        rotationOf({
          fingers,
          palm: AutoMovieEngineVector3.scale(grip.normal, -1),
        });
      let point: IAutoMovieVector3 = target;
      let rotation: IAutoMovieQuaternion = turned;
      const hang: IAutoMovieVector3 = hangOf(posture);
      let bend: IAutoMovieVector3 = hang;
      if (s < 1) {
        const hand: IFree = free();
        point = AutoMovieEngineVector3.prepareLerp(hand.position, target)(s);
        rotation = AutoMovieEngineQuaternion.prepareSlerp(
          hand.rotation,
          turned,
        )(s);
        // The elbow leaves where the posture shows it, so a hand taken from or given back to its rest keeps its elbow's side at the end it is free.
        if (hand.pole !== undefined)
          bend = AutoMovieEngineVector3.prepareLerp(hand.pole, hang)(s);
      }
      const closing: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const bone of Object.keys(closed) as AutoMovieHumanoidBone[]) {
        // The fingers start as the posture shows them, so a hold that begins
        // mid-motion does not snap the hand to its relaxed shape.
        const from: readonly [number, number, number] = posture.joints[bone] ??
          relaxed[bone] ?? [0, 0, 0];
        const to: readonly [number, number, number] = closed[bone]!;
        closing[bone] = [
          from[0] + (to[0] - from[0]) * s,
          from[1] + (to[1] - from[1]) * s,
          from[2] + (to[2] - from[2]) * s,
        ];
      }
      return {
        arm: {
          point,
          rotation,
          bend,
          ...(contact === undefined ? {} : { contact }),
          planted: s >= 1,
        },
        fingers: closing,
      };
    };
  }
  /*
   * A mounted hand's exact wrist goal and the axis the fingers follow.
   */
  interface IWrist {
    point: IAutoMovieVector3;
    fingers: IAutoMovieVector3;
    /*
     * The material-aligned wrist rotation, if the point came from a rein.
     */
    rotation?: IAutoMovieQuaternion;
    /*
     * The rein's actual palm offset, preserved by the arm fit.
     */
    contact?: IAutoMovieVector3;
  }

  /*
   * Acquire the selected hand using this query's relaxed origin and current
   * grip.
   */
  type Taking = Record<
    AutoMovieHumanSide,
    (
      grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
      closed: IAutoMovieMotionHumanPosture["joints"],
    ) => IAutoMovieMotionHumanMountRider.IHoldResult
  >;
}

/*
 * The rider's forward direction when the grip has yet to establish its finger
 * side.
 */
function forward(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(posture), {
    x: 0,
    y: 0,
    z: 1,
  });
}

/*
 * Both free wrists observed from one unoccupied upper-body fit.
 */
const BOTH_HANDS: readonly AutoMovieHumanoidBone[] = ["leftHand", "rightHand"];
