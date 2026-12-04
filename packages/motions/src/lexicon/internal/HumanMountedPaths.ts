import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { HumanMount } from "./HumanMount";
import { HumanMountedFrame } from "./HumanMountedFrame";
import type { HumanMountedSeats } from "./HumanMountedSeats";
import { HumanMountedStirrups } from "./HumanMountedStirrups";
import { HumanMountedStride } from "./HumanMountedStride";
import type { HumanMountedTimeline } from "./HumanMountedTimeline";
import { prepareHangMountedLeg } from "./prepareHangMountedLeg";
import { prepareHeelMountedFoot } from "./prepareHeelMountedFoot";

/*
 * The paths a mounted performance (`HumanMounted`) prepares between its key
 * postures: where the hips are, how far the carrier strays from its
 * stride-averaged path while the performance is out of the saddle, and which
 * feet must swing over the carrier on their way to the next figure.
 */
export namespace HumanMountedPaths {
  /*
   * How far above the higher end of its way a foot that must swing over the
   * carrier passes, thigh lengths (provisional).
   */
  export const RISE: number = 0.25;

  /*
   * The middle of a posture's hip joints.
   * Parameter body: The body.
   * Returns: A reader of the posture, giving the point in the posture's frame.
   */
  export function prepareHips(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
    const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
      const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = hips(
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
      );
      return AutoMovieEngineVector3.prepareLerp(joints.left, joints.right)(0.5);
    };
  }

  /*
   * The point the hips swing about between two keys: the middle of the ankles
   * when both feet stay planted where they are in both keys, as on their
   * stirrups; none otherwise.
   * Parameter from: The earlier key.
   * Parameter to: The later key.
   * Returns: The pivot, or none.
   */
  export function pivot(
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ): IAutoMovieVector3 | undefined {
    const ankles: IAutoMovieVector3[] = [];
    for (const side of ["left", "right"] as const) {
      const a: IAutoMovieHumanLimbGoal | undefined =
        side === "left" ? from.limbs.leftLeg : from.limbs.rightLeg;
      const b: IAutoMovieHumanLimbGoal | undefined =
        side === "left" ? to.limbs.leftLeg : to.limbs.rightLeg;
      if (
        a?.planted !== true ||
        b?.planted !== true ||
        AutoMovieEngineVector3.distance(a.point, b.point) > 1e-3
      )
        return undefined;
      ankles.push(b.point);
    }
    return AutoMovieEngineVector3.prepareLerp(ankles[0]!, ankles[1]!)(0.5);
  }

  /*
   * The hips a share of the way between two keys: straight, or about a pivot,
   * the direction turned and the distance from the pivot blended, so the hips
   * never come nearer to or further from the feet than at both ends.
   * Parameter from: The earlier hips.
   * Parameter to: The later hips.
   * Parameter about: The pivot, or none for a straight way.
   * Returns: A reader of the ratio, 0 to 1, giving the hips.
   */
  export function prepareSwing(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    about: IAutoMovieVector3 | undefined,
  ): (ratio: number) => IAutoMovieVector3 {
    const straight: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(from, to);
    if (about === undefined) return straight;
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(from, about);
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, about);
    const ra: number = AutoMovieEngineVector3.length(a);
    const rb: number = AutoMovieEngineVector3.length(b);
    const unitA: IAutoMovieVector3 = AutoMovieEngineVector3.scale(a, 1 / ra);
    const unitB: IAutoMovieVector3 = AutoMovieEngineVector3.scale(b, 1 / rb);
    const direction: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(unitA, unitB);
    return (ratio: number): IAutoMovieVector3 => {
      const turned: IAutoMovieVector3 = direction(ratio);
      const length: number = AutoMovieEngineVector3.length(turned);
      if (length < 1e-6) return straight(ratio);
      return AutoMovieEngineVector3.add(
        about,
        AutoMovieEngineVector3.scale(turned, (ra + (rb - ra) * ratio) / length),
      );
    };
  }

  /*
   * A posture whose planted feet bearing on their balls are turned toes-down
   * where the shank would lean past the ankle's range (`heelMountedFoot`).
   * Parameter body: The body.
   * Returns: A reader of the posture, in any frame, giving the posture with its
   * planted leg goals turned where needed.
   */
  export function prepareHeels(
    body: IAutoMovieMotionHumanBody,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    const heeling: Record<
      AutoMovieHumanSide,
      ReturnType<typeof prepareHeelMountedFoot>
    > = {
      left: prepareHeelMountedFoot(body, "left"),
      right: prepareHeelMountedFoot(body, "right"),
    };
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const joints: Record<AutoMovieHumanSide, IAutoMovieVector3> = hips(
        posture.root,
        humanPostureHeading(posture),
        posture.joints.hips,
      );
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const side of ["left", "right"] as const) {
        const goal: IAutoMovieHumanLimbGoal | undefined =
          side === "left" ? limbs.leftLeg : limbs.rightLeg;
        if (goal?.planted === true && goal.on === undefined) {
          const heeled: IAutoMovieHumanLimbGoal = heeling[side](
            goal,
            joints[side],
          );
          if (side === "left") limbs.leftLeg = heeled;
          else limbs.rightLeg = heeled;
        }
      }
      return { ...posture, limbs };
    };
  }

  /*
   * A posture without arm goals: the arms posed by their joints, so a hand's
   * hold blends from where those joints put it.
   * Parameter posture: The posture.
   * Returns: The posture without its arm goals.
   */
  export function unarmed(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      limbs: prepareWithout(["leftArm", "rightArm"])(posture.limbs),
    };
  }

  /*
   * A posture's limb goals without some limbs, the others in the order the
   * goals list them.
   * Parameter omitted: The limbs left out.
   * Returns: A reader of the limb goals, giving them without those.
   */
  export function prepareWithout(
    omitted: readonly AutoMovieHumanLimb[],
  ): (
    goals: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"] {
    let leftArm: boolean = true;
    let rightArm: boolean = true;
    let leftLeg: boolean = true;
    let rightLeg: boolean = true;
    for (const limb of omitted)
      switch (limb) {
        case "leftArm":
          leftArm = false;
          break;
        case "rightArm":
          rightArm = false;
          break;
        case "leftLeg":
          leftLeg = false;
          break;
        case "rightLeg":
          rightLeg = false;
          break;
      }
    return (
      goals: IAutoMovieMotionHumanPosture["limbs"],
    ): IAutoMovieMotionHumanPosture["limbs"] => {
      let kept: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const limb of Object.keys(goals) as AutoMovieHumanLimb[])
        switch (limb) {
          case "leftArm":
            if (leftArm) kept = { ...kept, leftArm: goals.leftArm };
            break;
          case "rightArm":
            if (rightArm) kept = { ...kept, rightArm: goals.rightArm };
            break;
          case "leftLeg":
            if (leftLeg) kept = { ...kept, leftLeg: goals.leftLeg };
            break;
          case "rightLeg":
            if (rightLeg) kept = { ...kept, rightLeg: goals.rightLeg };
            break;
        }
      return kept;
    };
  }

  /*
   * Where a figure's held contacts are at a film second, in the carrier frame
   * then: the points the hands must keep in reach.
   * Parameter support: The carrier.
   * Parameter figure: The figure.
   * Returns: A reader of the carrier frame at the second and film seconds,
   * giving each holding hand's contact point, in the carrier frame.
   */
  export function prepareGrips(
    support: IAutoMovieMotionHumanPropReader,
    figure: IAutoMovieMotionHumanMounted.IFigure,
  ): (
    now: IAutoMovieRigidTransform,
    t: number,
  ) => Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> {
    const left: string | undefined = figure.supports?.leftHand;
    const right: string | undefined = figure.supports?.rightHand;
    const leftContact =
      left === undefined
        ? undefined
        : HumanMountedFrame.prepareContact(support, left);
    const rightContact =
      right === undefined
        ? undefined
        : HumanMountedFrame.prepareContact(support, right);
    return (
      now: IAutoMovieRigidTransform,
      t: number,
    ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> => {
      const out: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
      const back = (
        contact: (t: number) => IAutoMovieVector3,
      ): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(now.rotation),
          AutoMovieEngineVector3.subtract(contact(t), now.position),
        );
      if (leftContact !== undefined) out.left = back(leftContact);
      if (rightContact !== undefined) out.right = back(rightContact);
      return out;
    };
  }

  /*
   * Whether a figure names its supports: a figure that names any is held by
   * those alone, so a foot it does not name leaves its stirrup in the figure's
   * transfer (its window closes where the transfer starts) and hangs; a figure
   * that names none keeps the entry's feet as they were.
   * Parameter figure: The figure.
   * Returns: True when it names any support.
   */
  export function names(figure: IAutoMovieMotionHumanMounted.IFigure): boolean {
    const supports: IAutoMovieMotionHumanMounted.ISupports | undefined =
      figure.supports;
    return (
      supports !== undefined &&
      (supports.leftHand !== undefined ||
        supports.rightHand !== undefined ||
        supports.leftFoot !== undefined ||
        supports.rightFoot !== undefined ||
        supports.leftKnee !== undefined ||
        supports.rightKnee !== undefined ||
        supports.rightThigh !== undefined)
    );
  }

  /*
   * The entered seat for a figure: the entry as it was, or, where the figure
   * names the stirrups it keeps, the entry with each planted foot it does not
   * name hanging free (`hangMountedLeg`), a stirrup lost.
   * Parameter body: The body.
   * Parameter entry: The entered posture, in the carrier frame.
   * Parameter figure: The entered figure.
   * Parameter planted: Whether each entry foot stands on something.
   * Returns: The figure's key posture.
   */
  export function entered(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanPosture,
    figure: IAutoMovieMotionHumanMounted.IFigure,
    planted: Readonly<Record<AutoMovieHumanSide, boolean>>,
  ): IAutoMovieMotionHumanPosture {
    if (!names(figure)) return entry;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...entry.limbs };
    for (const side of ["left", "right"] as const) {
      const named: string | undefined =
        side === "left"
          ? figure.supports?.leftFoot
          : figure.supports?.rightFoot;
      if (planted[side] && named === undefined) {
        const hung: IAutoMovieHumanLimbGoal = prepareHangMountedLeg(
          body,
          side,
        )(entry);
        if (side === "left") limbs.leftLeg = hung;
        else limbs.rightLeg = hung;
      }
    }
    return { ...entry, limbs };
  }

  /*
   * The contact window a figure's supporting part holds on the carrier: a grip
   * for a hand, a plant for a sole (on its stirrup's own frame when one is
   * named), a knee bearing on its region, the right thigh bearing over its
   * bar.
   * Parameter part: The supporting part.
   * Parameter on: The carrier's subject id.
   * Parameter point: The carrier's point the part rests on, when the figure names
   * one.
   * Returns: The window over the whole performance, which the clock then cuts.
   */
  export function window(
    part: HumanMountedSeats.Part,
    on: string,
    point?: string,
  ): IAutoMovieMotionHumanContactWindow {
    const support: IAutoMovieMotionHumanContactWindow["support"] = {
      kind: "prop",
      subject: on,
    };
    if (part === "leftHand" || part === "rightHand")
      return { part, kind: "grip", start: 0, end: 1, support };
    // A sole on a named stirrup rides the stirrup's own frame, which swings
    // on the moving horse, not the horse's; the ball is what bears on the
    // tread, the point a leg aid turns the foot about, so it is the contact.
    if (part === "leftFoot" || part === "rightFoot")
      return {
        part,
        kind: "plant",
        start: 0,
        end: 1,
        support:
          point === undefined ? support : { kind: "prop", subject: on, point },
        socket: "ball",
      };
    if (part === "leftKnee")
      return {
        part: "leftLowerLeg",
        kind: "bear",
        start: 0,
        end: 1,
        support,
        region: "kneeLeft",
      };
    if (part === "rightKnee")
      return {
        part: "rightLowerLeg",
        kind: "bear",
        start: 0,
        end: 1,
        support,
        region: "kneeRight",
      };
    return { part: "rightUpperLeg", kind: "bear", start: 0, end: 1, support };
  }

  /*
   * How far the carrier contact rises or falls from its stride-averaged path
   * while the performance is out of the saddle, read in world height so the
   * trajectory's own travel does not count.
   * Parameter carrier: The carrier frame reader.
   * Parameter start: The performance's start, film seconds.
   * Parameter clock: The performance's clock.
   * Parameter figures: The figures.
   * Parameter stride: The stride, seconds; none gives 0.
   * Returns: The greatest departure, metres.
   */
  export function slack(
    carrier: HumanMountedFrame.Reader,
    start: number,
    clock: HumanMountedTimeline,
    figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
    stride: number | undefined,
  ): number {
    let most: number = 0;
    if (stride === undefined) return most;
    const level = HumanMountedStride.prepareLevel(carrier, stride);
    figures.forEach(
      (figure: IAutoMovieMotionHumanMounted.IFigure, i: number): void => {
        if (!HumanMountedStirrups.free(figure.seat)) return;
        const figureStart: number = start + clock.starts[i]!;
        const span: number =
          clock.arrivals[i]! - clock.starts[i]! + figure.hold;
        const count: number = Math.ceil(
          (2 * HumanMountedStride.SAMPLES * span) / stride,
        );
        for (let k: number = 0; k <= count; ++k) {
          const t: number = figureStart + (k / count) * span;
          const averaged: IAutoMovieVector3 = level(t, { x: 0, y: 0, z: 0 });
          most = Math.max(most, Math.abs(carrier(t).position.y - averaged.y));
        }
      },
    );
    return most;
  }

  /*
   * The ball a foot pivots about between two keys: the foot planted on its ball
   * in both, the ball on the same place within the campaign's 5 mm contact
   * bound (`HumanMount.ON`), as a foot kept in its stirrup while the seat
   * turns; none otherwise.
   * Parameter from: The earlier key.
   * Parameter to: The later key.
   * Parameter side: The foot.
   * Returns: The ball, in the keys' frame, or none.
   */
  export function rested(
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IAutoMovieVector3 | undefined {
    function ball(
      goal: IAutoMovieHumanLimbGoal | undefined,
    ): IAutoMovieVector3 | undefined {
      return goal?.planted === true &&
        goal.contact !== undefined &&
        goal.rotation !== undefined &&
        goal.on === undefined
        ? AutoMovieEngineVector3.add(
            goal.point,
            AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
          )
        : undefined;
    }
    const a: IAutoMovieVector3 | undefined = ball(
      side === "left" ? from.limbs.leftLeg : from.limbs.rightLeg,
    );
    const b: IAutoMovieVector3 | undefined = ball(
      side === "left" ? to.limbs.leftLeg : to.limbs.rightLeg,
    );
    return a !== undefined &&
      b !== undefined &&
      AutoMovieEngineVector3.distance(a, b) <= HumanMount.ON
      ? b
      : undefined;
  }

  /*
   * The feet that swing over the carrier into each figure: a foot whose
   * straight way to its next place would pass through the carrier's colliders
   * passes instead through a point above the higher end, `RISE` thighs up,
   * midway along; a foot kept on the same stirrup, or planted on its ball at
   * the same place at both ends (`rested`), stays on it.
   * Parameter seats: The seats' context, for the body and the colliders.
   * Parameter entry: The entered posture in the carrier frame.
   * Parameter keys: Each figure's key posture.
   * Parameter figures: The figures.
   * Parameter planted: Whether each entry foot stands on something.
   * Returns: For each figure, the waypoint of each foot that swings.
   */
  export function arcs(
    seats: HumanMountedSeats.IContext,
    entry: IAutoMovieMotionHumanPosture,
    keys: readonly IAutoMovieMotionHumanPosture[],
    figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
    planted: Readonly<Record<AutoMovieHumanSide, boolean>>,
  ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>[] {
    const m: IAutoMovieMotionHumanBody["measure"] = seats.body.measure;
    return keys.map(
      (
        key: IAutoMovieMotionHumanPosture,
        i: number,
      ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> => {
        const out: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
        for (const side of ["left", "right"] as const) {
          const left: boolean = side === "left";
          const earlier: IAutoMovieMotionHumanPosture =
            i === 0 ? entry : keys[i - 1]!;
          const a: IAutoMovieVector3 | undefined = (
            left ? earlier.limbs.leftLeg : earlier.limbs.rightLeg
          )?.point;
          const b: IAutoMovieVector3 | undefined = (
            left ? key.limbs.leftLeg : key.limbs.rightLeg
          )?.point;
          const was: string | undefined =
            i === 0
              ? planted[side]
                ? left
                  ? figures[0]!.supports?.leftFoot
                  : figures[0]!.supports?.rightFoot
                : undefined
              : left
                ? figures[i - 1]!.supports?.leftFoot
                : figures[i - 1]!.supports?.rightFoot;
          if (
            a === undefined ||
            b === undefined ||
            AutoMovieEngineVector3.distance(a, b) < 1e-6 ||
            (was !== undefined &&
              was ===
                (left
                  ? figures[i]!.supports?.leftFoot
                  : figures[i]!.supports?.rightFoot)) ||
            rested(i === 0 ? entry : keys[i - 1]!, key, side) !== undefined
          )
            continue;
          const chord: (ratio: number) => IAutoMovieVector3 =
            AutoMovieEngineVector3.prepareLerp(a, b);
          let clear: boolean = true;
          for (let k: number = 0; k < 4 && clear; ++k)
            clear =
              seats.clear(chord(k / 4), chord((k + 1) / 4)) >= m.shankRadius;
          if (!clear)
            out[side] = {
              x: b.x,
              y: Math.max(a.y, b.y) + RISE * m.thigh,
              z: (a.z + b.z) / 2,
            };
        }
        return out;
      },
    );
  }
}
