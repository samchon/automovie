import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrutchSit,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropWear,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanHand } from "../../posture/internal/HumanHand";
import { crutchSitPath } from "./crutchSitPath";

/*
 * Read the kit.
 * Parameter context: The crutch sit's context.
 * Returns: The kit.
 * When a crutch declares no grip or no tip.
 */
export function crutchSitKit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrutchSit>,
): crutchSitKit.IKit {
  const p: IAutoMovieMotionHumanCrutchSit = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const injured: AutoMovieHumanSide = p.injured ?? "left";
  function subject(side: AutoMovieHumanSide): string {
    return side === "left" ? p.left : p.right;
  }
  function affordances(
    side: AutoMovieHumanSide,
  ): readonly IAutoMovieAffordance[] {
    return context.prop(subject(side)).prop.affordances ?? [];
  }
  return {
    body,
    entry,
    injured,
    sound: injured === "left" ? "right" : "left",
    crutch: {
      left: crutchSitPath.crutch(p.left, affordances("left")),
      right: crutchSitPath.crutch(p.right, affordances("right")),
    },
    subject,
    affordances,
    start: (side: AutoMovieHumanSide): IAutoMovieRigidTransform =>
      context.prop(subject(side)).frame(context.start),
    goal: (
      hand: AutoMovieHumanSide,
    ): ((
      held: IAutoMovieMotionHumanHeld.IHeld,
    ) => (frame: IAutoMovieRigidTransform) => IAutoMovieHumanLimbGoal) => {
      const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
        body,
        hand,
        0.2,
      )(entry);
      const place: ReturnType<typeof HumanHand.preparePlace> =
        HumanHand.preparePlace(body, hand, "grip");
      return (
        held: IAutoMovieMotionHumanHeld.IHeld,
      ): ((frame: IAutoMovieRigidTransform) => IAutoMovieHumanLimbGoal) => {
        const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          held.frame.rotation,
        );
        return (frame: IAutoMovieRigidTransform): IAutoMovieHumanLimbGoal => {
          const rotation: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(frame.rotation, back),
            );
          const at: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              rotation,
              held.frame.position,
            ),
          );
          return { ...place(at, rotation), bend };
        };
      };
    },
    write:
      injured === "left"
        ? (
            posture: IAutoMovieMotionHumanPosture,
            arms: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>,
            leg: IAutoMovieHumanLimbReference,
          ): IAutoMovieMotionHumanPosture => {
            const { leftLeg: dropped, ...limbs } = {
              ...posture.limbs,
              leftArm: arms.left,
              rightArm: arms.right,
            };
            return {
              ...posture,
              limbs,
              joints: {
                ...posture.joints,
                leftUpperLeg: [...leg.upper],
                leftLowerLeg: [...leg.lower],
              },
            };
          }
        : (
            posture: IAutoMovieMotionHumanPosture,
            arms: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>,
            leg: IAutoMovieHumanLimbReference,
          ): IAutoMovieMotionHumanPosture => {
            const { rightLeg: dropped, ...limbs } = {
              ...posture.limbs,
              leftArm: arms.left,
              rightArm: arms.right,
            };
            return {
              ...posture,
              limbs,
              joints: {
                ...posture.joints,
                rightUpperLeg: [...leg.upper],
                rightLowerLeg: [...leg.lower],
              },
            };
          },
    at: (plan: IAutoMovieMotionHumanActionPlan, name: string): number =>
      plan.duration *
      (plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)
        ?.share ?? 1),
  };
}

/*
 * What the crutch sit's two orders share: the sides, the crutches and their
 * staged frames, the hand goal that holds a crutch on a frame, the writing of
 * the arms and the injured leg over the body's posture, and the order's result
 * the law trajectories.
 */
export namespace crutchSitKit {
  /*
   * The crutch sit's shared reads.
   */
  export interface IKit {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The posture the act starts from.
     */
    entry: IAutoMovieMotionHumanPosture;

    /*
     * The injured side, whose leg is held off the floor and whose hand holds
     * both crutches seated.
     */
    injured: AutoMovieHumanSide;

    /*
     * The sound side.
     */
    sound: AutoMovieHumanSide;

    /*
     * Each side's crutch.
     */
    crutch: Record<AutoMovieHumanSide, crutchSitPath.ICrutch>;

    /*
     * A side's crutch subject.
     */
    subject: (side: AutoMovieHumanSide) => string;

    /*
     * A side's crutch contacts.
     */
    affordances: (side: AutoMovieHumanSide) => readonly IAutoMovieAffordance[];

    /*
     * A side's crutch's world frame at the act's start.
     */
    start: (side: AutoMovieHumanSide) => IAutoMovieRigidTransform;

    /*
     * The goal of a hand that holds a crutch, by its offset, on a world frame.
     */
    goal: (
      hand: AutoMovieHumanSide,
    ) => (
      held: IAutoMovieMotionHumanHeld.IHeld,
    ) => (frame: IAutoMovieRigidTransform) => IAutoMovieHumanLimbGoal;

    /*
     * The posture with both arms' goals and the injured leg's angles written
     * over it.
     */
    write: (
      posture: IAutoMovieMotionHumanPosture,
      arms: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>,
      leg: IAutoMovieHumanLimbReference,
    ) => IAutoMovieMotionHumanPosture;

    /*
     * An event's second in a plan, its end when the plan has none.
     */
    at: (plan: IAutoMovieMotionHumanActionPlan, name: string) => number;
  }

  /*
   * One order's plan before the arms are traced.
   */
  export interface IOrder {
    /*
     * Seconds.
     */
    duration: number;

    /*
     * Second the hands hold the crutches, from which the arms follow the goals.
     */
    ready: number;

    /*
     * The posture at a second, the arms' goals and the injured leg written.
     */
    posture: (t: number) => IAutoMovieMotionHumanPosture;

    /*
     * Contact windows.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];

    /*
     * Events.
     */
    events: IAutoMovieMotionEvent[];

    /*
     * Holds kept after the act.
     */
    holds: IAutoMovieMotionPropHold[];

    /*
     * Props worn on a bone.
     */
    wears: IAutoMovieMotionPropWear[];

    /*
     * The base the act leaves.
     */
    base: IAutoMovieMotionHumanActionPlan["base"];
  }

  /*
   * How far apart the two crutches stand in one hand, metres (provisional: two
   * shafts side by side).
   */
  export const SPACING: number = 0.035;

  /*
   * How far ahead of the chest's front the gathered crutches stand, metres
   * (provisional: the underarm pad's half length and a hand's breadth clear of
   * the chest).
   */
  export const AHEAD: number = 0.2;

  /*
   * A crutch's upright frame where both crutches are gathered into the injured
   * side's hand, before a body standing on a posture: on the floor `AHEAD`
   * before the chest's front, the injured side's crutch half the hip's half
   * width toward the injured side, the sound side's crutch `SPACING` inside it,
   * so the sound hand reaches in front of the body and never across it.
   * Parameter kit: The kit.
   * Parameter posture: The standing posture, its root and heading.
   * Parameter side: The crutch's side.
   * Returns: The crutch's world frame, upright.
   */
  export function gathered(
    kit: IKit,
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IAutoMovieRigidTransform {
    const m: IAutoMovieMotionHumanBody["measure"] = kit.body.measure;
    const ahead: IAutoMovieVector3 = forward(posture.yaw);
    const aside: number =
      m.hipHalfWidth / 2 - (side === kit.injured ? 0 : SPACING);
    const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      { x: posture.root.x, y: 0, z: posture.root.z },
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(ahead, m.chestDepth / 2 + AHEAD),
        AutoMovieEngineVector3.scale(lateral(posture.yaw, kit.injured), aside),
      ),
    );
    return crutchSitPath.prepareSlid(kit.crutch[side], ahead)(
      tip,
      AutoMovieEngineVector3.add(tip, { x: 0, y: 1, z: 0 }),
    );
  }

  /*
   * Prepare a held leg's angles on a minimum-jerk share between two.
   * Parameter from: The angles left.
   * Parameter to: The angles reached.
   * Returns: The reader of the angles, from the ratio, clamped to 0 to 1.
   */
  export function prepareLeg(
    from: IAutoMovieHumanLimbReference,
    to: IAutoMovieHumanLimbReference,
  ): (ratio: number) => IAutoMovieHumanLimbReference {
    const mixes: readonly IMix[] = [
      prepareMix(from.upper, to.upper),
      prepareMix(from.lower, to.lower),
    ];
    return (ratio: number): IAutoMovieHumanLimbReference => {
      const s: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, Math.max(0, ratio)),
      );
      return {
        upper: mixes[0]!(s),
        lower: mixes[1]!(s),
      };
    };
  }

  /*
   * Prepare a limb goal on a minimum-jerk share between two.
   * Parameter a: The goal left.
   * Returns: The reader, from the goal reached, of the reader of the goal from
   * the ratio, clamped to 0 to 1.
   */
  export function prepareBlend(
    a: IAutoMovieHumanLimbGoal,
  ): (
    b: IAutoMovieHumanLimbGoal,
  ) => (ratio: number) => IAutoMovieHumanLimbGoal {
    const left: IAutoMovieQuaternion =
      a.rotation ?? AutoMovieEngineQuaternion.identity();
    return (
      b: IAutoMovieHumanLimbGoal,
    ): ((ratio: number) => IAutoMovieHumanLimbGoal) => {
      const point: (ratio: number) => IAutoMovieVector3 =
        AutoMovieEngineVector3.prepareLerp(a.point, b.point);
      const bend: (ratio: number) => IAutoMovieVector3 =
        AutoMovieEngineVector3.prepareLerp(a.bend, b.bend);
      const turn: (ratio: number) => IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          left,
          b.rotation ?? AutoMovieEngineQuaternion.identity(),
        );
      return (ratio: number): IAutoMovieHumanLimbGoal => {
        const s: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          Math.min(1, Math.max(0, ratio)),
        );
        return {
          ...b,
          point: point(s),
          bend: bend(s),
          rotation: turn(s),
        };
      };
    };
  }

  /*
   * The reader of the angles' mix between two sets on a share.
   */
  type IMix = (s: number) => [number, number, number];

  /*
   * Prepare the mix of three angles with their three differences.
   */
  function prepareMix(
    a: readonly [number, number, number],
    b: readonly [number, number, number],
  ): IMix {
    const d0: number = b[0] - a[0];
    const d1: number = b[1] - a[1];
    const d2: number = b[2] - a[2];
    return (s: number): [number, number, number] => [
      a[0] + d0 * s,
      a[1] + d1 * s,
      a[2] + d2 * s,
    ];
  }

  /*
   * A heading's level unit vector to one side, world.
   * Parameter yaw: The heading, degrees about +Y.
   * Parameter side: The side.
   * Returns: The unit vector.
   */
  export function lateral(
    yaw: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieVector3 {
    const r: number = (yaw * Math.PI) / 180;
    const sign: number = side === "left" ? 1 : -1;
    return { x: sign * Math.cos(r), y: 0, z: -sign * Math.sin(r) };
  }

  /*
   * A heading's level forward unit vector, world.
   * Parameter yaw: The heading, degrees about +Y.
   * Returns: The unit vector.
   */
  export function forward(yaw: number): IAutoMovieVector3 {
    const r: number = (yaw * Math.PI) / 180;
    return { x: Math.sin(r), y: 0, z: Math.cos(r) };
  }
}
