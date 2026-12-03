import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { KnockdownFloor } from "../../reaction/internal/KnockdownFloor";
import { HumanMountedFrame } from "./HumanMountedFrame";
import { HumanUnseatFlight } from "./HumanUnseatFlight";
import { prepareHeelMountedFoot } from "./prepareHeelMountedFoot";

/*
 * The shapes of a rider leaving a saddle (`HumanUnseat`): the slump over the
 * neck, the flight's blend from the carried seat into the lie or the stand, a
 * hand reaching the floor or the mane, the flank clearance a sideways fall must
 * keep, and the drag behind a stirrup. Every angle and time is a provisional
 * stage reading.
 */
export namespace HumanUnseatPose {
  /*
   * Seconds a rider takes to slump over the neck (provisional).
   */
  export const SLUMP: number = 0.8;

  /*
   * Seconds before the landing the falling side's hand meets the floor
   * (provisional).
   */
  export const TOUCH: number = 0.08;

  /*
   * Seconds the dragged body takes from the saddle to its lie behind the
   * stirrup (provisional).
   */
  export const DRAW: number = 0.4;

  /*
   * A standing shape: upright with the joints at rest.
   */
  export const STAND: KnockdownFloor.IFold = { pitch: 0, joints: {} };

  /*
   * The seated posture slumped over the neck by a ratio.
   * Parameter posture: The carried seat.
   * Parameter ratio: 0 upright to 1 slumped.
   * Returns: The posture.
   */
  export function slumped(
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture {
    if (ratio <= 0) return posture;
    const spine: readonly [number, number, number] = posture.joints.spine ?? [
      0, 0, 0,
    ];
    const chest: readonly [number, number, number] = posture.joints.chest ?? [
      0, 0, 0,
    ];
    const neck: readonly [number, number, number] = posture.joints.neck ?? [
      0, 0, 0,
    ];
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
      spine: [spine[0] + FLEX.spine * ratio, spine[1], spine[2]],
      chest: [chest[0] + FLEX.chest * ratio, chest[1], chest[2]],
      neck: [neck[0] + FLEX.neck * ratio, neck[1], neck[2]],
    };
    return { ...posture, joints };
  }

  /*
   * The flying posture: the carried seat blended into a lie or a stand by a
   * ratio, turned to its facing and placed at the root.
   * Parameter body: The body.
   * Parameter from: The posture at the release.
   * Parameter to: The lie or stand.
   * Parameter facing: The final heading, degrees.
   * Returns: A reader of the root now and the ratio, 0 at the release to 1 at
   * the landing, giving the posture, its limb goals carried with the root's
   * motion since the release and unplanted: the saddle's holds are let go
   * without a jump.
   */
  export function prepareFlying(
    body: IAutoMovieMotionHumanBody,
    from: IAutoMovieMotionHumanPosture,
    to: KnockdownFloor.IFold,
    facing: number,
  ): (
    root: IAutoMovieVector3,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    // The joints of either posture, from's first, each bone once.
    const bones: string[] = [
      ...Object.keys(from.joints),
      ...Object.keys(to.joints),
    ].filter(
      (value: string, at: number, list: readonly string[]): boolean =>
        list.indexOf(value) === at,
    );
    const blends: IBlend[] = (
      bones as (keyof IAutoMovieMotionHumanPosture["joints"])[]
    ).map(
      (bone: keyof IAutoMovieMotionHumanPosture["joints"]): IBlend => ({
        bone,
        a: from.joints[bone] ?? [0, 0, 0],
        b: (to.joints as IAutoMovieMotionHumanPosture["joints"])[bone] ?? [
          0, 0, 0,
        ],
      }),
    );
    const turn: number = AutoMovieEngineMath.wrapDegrees(facing - from.yaw);
    const fromHeading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      humanPostureHeading(from),
    );
    // Each limb that held the saddle, with its goal's place relative to the root at the release.
    const goals: IHeld[] = (
      Object.entries(from.limbs) as [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal][]
    ).map(
      ([limb, goal]: [AutoMovieHumanLimb, IAutoMovieHumanLimbGoal]): IHeld => ({
        limb,
        goal,
        point: AutoMovieEngineVector3.subtract(goal.point, from.root),
        bend: AutoMovieEngineVector3.subtract(goal.bend, from.root),
      }),
    );
    const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    const leftFoot: ReturnType<typeof prepareHeelMountedFoot> =
      prepareHeelMountedFoot(
        body,
        "left",
        AutoMovieEngineAnkleDorsiflexion.unloaded,
      );
    const rightFoot: ReturnType<typeof prepareHeelMountedFoot> =
      prepareHeelMountedFoot(
        body,
        "right",
        AutoMovieEngineAnkleDorsiflexion.unloaded,
      );
    return (
      root: IAutoMovieVector3,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const { bone, a, b } of blends)
        joints[bone] = [
          a[0] + (b[0] - a[0]) * ratio,
          a[1] + (b[1] - a[1]) * ratio,
          a[2] + (b[2] - a[2]) * ratio,
        ];
      const shown: IAutoMovieMotionHumanPosture = {
        ...from,
        root,
        yaw: from.yaw + turn * ratio,
        pitch: from.pitch + (to.pitch - from.pitch) * ratio,
        roll: from.roll * (1 - ratio),
        joints,
        limbs: {},
      };
      // The limbs that held the saddle let go but keep their place on the body: each goal is carried by the root's own motion since the release, unplanted, so nothing jumps.
      const carry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        humanPostureHeading(shown),
        fromHeading,
      );
      let limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const { limb, goal, point, bend } of goals)
        limbs = lay(limbs, limb, {
          ...goal,
          point: AutoMovieEngineVector3.add(
            root,
            AutoMovieEngineQuaternion.rotateVector(carry, point),
          ),
          bend: AutoMovieEngineVector3.add(
            root,
            AutoMovieEngineQuaternion.rotateVector(carry, bend),
          ),
          ...(goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.multiply(
                  carry,
                  goal.rotation,
                ),
              }),
          planted: false,
        });
      // A foot let go of its stirrup bears no weight: it turns toes-down about its ball as far as the shank leans past the unloaded dorsiflexion.
      const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
        shown.root,
        humanPostureHeading(shown),
        shown.joints.hips,
      );
      if (limbs.leftLeg !== undefined)
        limbs = lay(limbs, "leftLeg", leftFoot(limbs.leftLeg, hips.left));
      if (limbs.rightLeg !== undefined)
        limbs = lay(limbs, "rightLeg", rightFoot(limbs.rightLeg, hips.right));
      return { ...shown, limbs };
    };
  }

  /*
   * Where a hand holding nothing hangs: beside the hip, a quarter metre out and
   * a tenth below the root, turned by the posture's heading.
   * Parameter side: The hand.
   * Returns: A reader of the posture, giving the hand's place, world metres.
   */
  export function prepareHang(
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = {
      x: (side === "left" ? 1 : -1) * 0.25,
      y: -0.1,
      z: 0,
    };
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(posture),
          offset,
        ),
      );
  }

  /*
   * A hand reaching for a point by a ratio: its arm goal moves from where the
   * hand hangs to the point.
   * Parameter side: The hand.
   * Returns: A reader of the posture, the point, world metres, and the ratio,
   * 0 hanging to 1 at the point, giving the posture with the arm's goal.
   */
  export function prepareReach(
    side: AutoMovieHumanSide,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    ratio: number,
  ) => IAutoMovieMotionHumanPosture {
    const left: boolean = side === "left";
    const hang = prepareHang(side);
    const elbow: IAutoMovieVector3 = {
      x: (left ? 1 : -1) * 0.3,
      y: 0,
      z: -0.3,
    };
    return (
      posture: IAutoMovieMotionHumanPosture,
      point: IAutoMovieVector3,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      if (ratio <= 0) return posture;
      const turn: IAutoMovieQuaternion = humanPostureHeading(posture);
      const held: IAutoMovieHumanLimbGoal | undefined = left
        ? posture.limbs.leftArm
        : posture.limbs.rightArm;
      // From where the hand is held now, or where it hangs by the hip.
      const hanging: IAutoMovieVector3 = held?.point ?? hang(posture);
      // The new goal keeps only the held goal's elbow point, so the arm does not flip; its contact, turn and limits were the old hold's and do not carry to a new site.
      const goal: IAutoMovieHumanLimbGoal = {
        bend:
          held?.bend ??
          AutoMovieEngineVector3.add(
            hanging,
            AutoMovieEngineQuaternion.rotateVector(turn, elbow),
          ),
        point: AutoMovieEngineVector3.prepareLerp(hanging, point)(ratio),
        planted: ratio >= 1,
      };
      return {
        ...posture,
        limbs: lay(posture.limbs, left ? "leftArm" : "rightArm", goal),
      };
    };
  }

  /*
   * Where the falling side's hand meets the floor: out from the falling side's
   * shoulder by half the upper arm, below it on the floor.
   * Parameter side: The falling side.
   * Parameter body: The body.
   * Returns: A reader of the posture, giving world metres, on the floor.
   */
  export function prepareBeside(
    side: AutoMovieHumanSide,
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    // Out from the falling side's shoulder, not the hip: the hand comes down past the trunk's side, clear of the thigh.
    const sign: number = side === "left" ? 1 : -1;
    const offset: IAutoMovieVector3 = {
      x: sign * 0.5 * body.measure.upperArm,
      y: 0,
      z: 0,
    };
    const shoulder = prepareShoulder(body, side);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
        offset,
      );
      return {
        ...AutoMovieEngineVector3.add(shoulder(posture), out),
        y: body.measure.forearmRadius,
      };
    };
  }
  /*
   * The root's height standing.
   * Parameter body: The body.
   * Returns: Metres above the floor.
   */
  export function standingHeight(body: IAutoMovieMotionHumanBody): number {
    return body.measure.hipHeight;
  }

  /*
   * Refuse a sideways fall whose root would cross the carrier's flank below the
   * seat: inside the half width the rider's feet straddle, lower than the
   * seat.
   * Parameter body: The body.
   * Parameter entry: The seated entry posture.
   * Parameter origin: The carrier contact's frame at the act's start.
   * Parameter carrier: The carrier contact's frame reader.
   * Parameter release: The release, film seconds.
   * Parameter flight: The flight.
   * When the flight passes through the flank.
   */
  export function clearsFlank(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanPosture,
    origin: IAutoMovieRigidTransform,
    carrier: HumanMountedFrame.Reader,
    release: number,
    flight: HumanUnseatFlight.IFlight,
  ): void {
    const local = (
      frame: IAutoMovieRigidTransform,
      point: IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(frame.rotation),
        AutoMovieEngineVector3.subtract(point, frame.position),
      );
    const feet: number[] = [entry.limbs.leftLeg?.point, entry.limbs.rightLeg?.point]
      .filter((p): p is IAutoMovieVector3 => p !== undefined)
      .map((p: IAutoMovieVector3): number => Math.abs(local(origin, p).x));
    const flank: number =
      feet.length === 0
        ? body.measure.hipHalfWidth
        : Math.max(...feet) - body.measure.shankRadius;
    const at = HumanUnseatFlight.prepareAt(flight);
    for (let k: number = 1; k <= 8; ++k) {
      const t: number = (flight.land * k) / 8;
      const p: IAutoMovieVector3 = local(carrier(release + t), at(t));
      if (Math.abs(p.x) < flank && p.y < 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "push",
          value: AutoMovieEngineVector3.length(flight.push),
          feasible: null,
          reason: `the fall crosses the carrier's flank ${t.toFixed(3)} s after the release`,
          fix: "push the fall harder to the side, or fall backward or forward",
        });
    }
  }

  /*
   * A posture's shoulder joint on a side, where its trunk places it.
   * Parameter body: The body.
   * Parameter side: The side.
   * Returns: A reader of the posture, giving world metres.
   */
  export function prepareShoulder(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    // The joint where the posture's trunk actually places it, resolved for the upper arm alone, its limbs' goals left out.
    const left: boolean = side === "left";
    const bone: AutoMovieHumanoidBone = left ? "leftUpperArm" : "rightUpperArm";
    const index: number = left
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
    const requested: readonly AutoMovieHumanoidBone[] = [bone];
    const read = preparePoseBones(body, requested);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
      read(resolve({ ...posture, limbs: {} }).pose)[index]!.worldPosition;
  }

  /*
   * The first of a span's samples at which a hand's target comes within the
   * arm's reach of its shoulder.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter start: The span's start, local seconds.
   * Parameter end: The span's end, local seconds.
   * Parameter posture: The posture at a local second.
   * Parameter target: The hand's target at a local second, world metres.
   * Returns: The first reachable second, or undefined when none is.
   */
  export function reachable(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    start: number,
    end: number,
    posture: (t: number) => IAutoMovieMotionHumanPosture,
    target: (t: number) => IAutoMovieVector3,
  ): number | undefined {
    const m = body.measure;
    const arm: number = m.upperArm + m.forearm + 0.5 * m.hand;
    const shoulder = prepareShoulder(body, side);
    for (let k: number = 0; k <= 16; ++k) {
      const t: number = start + ((end - start) * k) / 16;
      if (
        AutoMovieEngineVector3.distance(shoulder(posture(t)), target(t)) <= arm
      )
        return t;
    }
    return undefined;
  }

  /*
   * The slump's trunk and neck flexion, degrees (provisional).
   */
  const FLEX: Readonly<Record<FLEXEntryItem, number>> = {
    spine: 35,
    chest: 25,
    neck: 30,
  };
}

/*
 * The limbs with one limb's goal set.
 */
function lay(
  limbs: IAutoMovieMotionHumanPosture["limbs"],
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieMotionHumanPosture["limbs"] {
  if (limb === "leftArm") return { ...limbs, leftArm: goal };
  if (limb === "rightArm") return { ...limbs, rightArm: goal };
  if (limb === "leftLeg") return { ...limbs, leftLeg: goal };
  return { ...limbs, rightLeg: goal };
}

/*
 * A joint's angles at the release and at the end of the flight.
 */
interface IBlend {
  bone: keyof IAutoMovieMotionHumanPosture["joints"];
  a: readonly [number, number, number];
  b: readonly [number, number, number];
}

/*
 * A limb that held the saddle: its goal and where the goal's point and bend lie
 * from the root at the release.
 */
interface IHeld {
  limb: AutoMovieHumanLimb;
  goal: IAutoMovieHumanLimbGoal;
  point: IAutoMovieVector3;
  bend: IAutoMovieVector3;
}

/*
 * The alternatives of `FLEXEntryItem`'s site.
 */
type FLEXEntryItem = "spine" | "chest" | "neck";
