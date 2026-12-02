import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanThrowObject,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieMotionManner,
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { prepareHumanArmTargetFromWrist } from "../../compose/internal/humanArmTargetFromWrist";
import { prepareHumanArmTargetOrigin } from "../../compose/internal/humanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../../compose/internal/humanArmTargetPoint";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionManner } from "../../compose/internal/motionManner";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePlaceHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { throwObjectAim } from "../throwObject/throwObjectAim";
import { throwObjectBalance } from "../throwObject/throwObjectBalance";
import { throwObjectForm } from "../throwObject/throwObjectForm";
import { throwObjectLever } from "../throwObject/throwObjectLever";
import { throwObjectRelease } from "../throwObject/throwObjectRelease";
import { throwObjectSwing } from "../throwObject/throwObjectSwing";
import { precisionThrow } from "./precisionThrow";
import { prepareThrowObjectCurve } from "./throwObjectCurve";
import { throwObjectLaunch } from "./throwObjectLaunch";
import { motionClockSequence } from "../../compose/internal/motionClockSequence";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * Throwing a held object to a target: overarm, underarm, or a gentle toss.
 *
 * The goal is a launch: the object, held at the hand's grip, leaves the hand at
 * the release with the velocity whose drag-free ballistic path takes the point
 * that flies, the held prop's own origin (or the grip of an empty hand,
 * `throwObjectLever`), through the target. The release angle is the style's
 * (`throwObjectForm.ANGLE`, provisional; underarm precision throws regulate
 * speed and angle by distance, Dupuy, Mottet and Ripoll 2000, J Sports Sci
 * 18:375), and the speed follows from the range equation `v^2 = g d^2 / (2
 * cos^2 a (d tan a - h))` for the horizontal distance `d` and the rise `h` to
 * the target; a target the angle cannot reach is refused. The chamber and the
 * finish are places around the standing shoulder in arm lengths
 * (`throwObjectForm.PLACES`, provisional); the release is read from the
 * shoulder of the trunk's release pose, at the arm's reach for the elbow's
 * flexion where a study gives it (throwObjectRelease). The hand is drawn
 * back to the chamber on minimum-jerk progress (the windup), then driven on a
 * cubic Hermite curve from rest at the chamber to the launch velocity, taking
 * twice the path's length over the launch speed (the time of constant
 * acceleration from rest), carries that velocity unchanged for
 * `throwObjectForm.CARRY` seconds on each side of the release point, so the
 * launch does not depend on the instant the hand opens within it, and goes on
 * to rest at the finish over the same time; it holds, then returns to where it
 * hung. The trunk turns toward the throwing side in the windup, back square to
 * the line by the release and through to the other side by the finish, so the
 * trunk leads the arm (the proximal-to-distal sequence, Putnam 1993, J Biomech
 * 26 Suppl 1:125), and inclines forward from the cocking to the style's
 * `throwObjectForm.TILT` at release (Fleisig et al. 1999), rising again in the
 * recovery. Events: `windup` at the start, `cocked` (the end of cocking,
 * Fleisig et al. 1995's maximum external rotation for an overarm throw),
 * `release`, `followThrough`, `recover`.
 *
 * The plan carries its launch (`of`), so a catcher can intercept the path. A
 * thrown `prop` rides the hand by a grip window to the release and is launched
 * there (`IHumanActionPlan.launches`), so it flies the same path; `angle`
 * replaces the style's release angle for a row with its own. An `implement`
 * held in the hand lengthens the lever the launch leaves from and stays held
 * after it (`holds`), only the prop flying; a `turns` attitude spins the prop
 * at the lever's rate rounded to whole half turns to the target
 * (`throwObjectLever`). Not yet: the stride, the two-hand chest pass and
 * overhead throws, the thrown prop riding the implement before the release (it
 * leaves from the implement's point, set on its way, until a prop can hold a
 * prop), the release-timing scatter of the endpoint-error model (Hore et al.
 * 1995), and feints.
 */
export namespace throwObject {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "throwObject";

  /*
   * The launch is the throw's physical outcome. Prop flight starts at its own
   * release.
   */
  export const physical: boolean = true;

  /*
   * Cancel table: the thrower stands or walks once the follow-through ends, and
   * may catch what it threw from the release on.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    catchObject: [
      {
        window: { start: "release", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.1,
      },
    ],
    stand: [after()],
    walk: [after()],
  };

  /*
   * May be performed over a carrier, such as seated or while another action
   * carries the body: it claims only the parts it moves.
   */
  export const overlay: boolean = true;

  /*
   * Seconds before and after the release through which the hand carries its
   * launch velocity (`throwObjectForm.CARRY`).
   */
  export const CARRY: number = throwObjectForm.CARRY;

  /*
   * A launch's drag-free path (`throwObjectLaunch.preparePath`).
   */
  export const preparePath = throwObjectLaunch.preparePath;

  /*
   * Plan a throw.
   * Parameter context: The action's context.
   * Returns: The plan with its launch.
   * When the release angle cannot reach the target.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
  ): IAutoMovieMotionHumanThrowObject.IPlan {
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const style: IAutoMovieMotionHumanThrowObjectForm.Style =
      context.params.style ?? "overarm";
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const left: boolean = side === "left";
    const outward: number = left ? 1 : -1;
    const arm: number = m.upperArm + m.forearm;
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      context.params.manner,
    );
    const {
      frame,
      chamber,
      finish,
      target,
      toward,
      up,
      stance,
      release,
      implement,
      lever,
      velocity,
      accelerate,
      before,
      after,
    }: ReturnType<typeof throwObjectAim> = throwObjectAim(
      context,
      body,
      style,
      side,
      outward,
      arm,
    );

    // The styled windup leads into the fixed acceleration and release phases.
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockSequence([
        { name: "windup", duration: throwObjectForm.WINDUP[style] },
        { name: "cocked", duration: accelerate },
        { name: "release", duration: 2 * accelerate },
        { name: "followThrough", duration: 0.15 },
        { name: "recover", duration: 0.5 },
      ]),
      modifiers,
      { holds: ["followThrough"], fixed: ["cocked", "release"] },
    );
    const duration: number = clock.end;
    const cockedAt: number = clock.time("cocked");
    const releasedAt: number = clock.time("release");
    const followedAt: number = clock.time("followThrough");
    const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
      context,
      duration,
    );

    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    // The carry's interval about the release.
    const carryStart: number = releasedAt - throwObjectForm.CARRY;
    const carryEnd: number = releasedAt + throwObjectForm.CARRY;
    const accelerating: number = carryStart - cockedAt;
    const following: number = followedAt - releasedAt - throwObjectForm.CARRY;
    const accelerateCurve: ReturnType<typeof prepareThrowObjectCurve> =
      prepareThrowObjectCurve(chamber, still, before, velocity, accelerating);
    const followCurve: ReturnType<typeof prepareThrowObjectCurve> =
      prepareThrowObjectCurve(after, velocity, finish, still, following);
    const restBones: IAutoMovieResolvedBones = preparePoseBones(body, [
      `${side}Hand`,
    ])(context.entry.pose);
    const origin: IAutoMovieMotionHumanArmTarget.IOrigin =
      prepareHumanArmTargetOrigin(body, side, "grip")(restBones, {
        origin: context.entry.posture.root,
        yaw: context.entry.posture.yaw,
      });
    // Carry uses the lever's rotation, or the held orientation without an implement.
    const cocking: IAutoMovieQuaternion = lever.rotation(
      -throwObjectForm.CARRY,
    );
    const carriedOut: IAutoMovieQuaternion = lever.rotation(
      throwObjectForm.CARRY,
    );
    const finished: IAutoMovieQuaternion = HumanHand.prepareRotation(side)({
      fingers: toward,
      palm: AutoMovieEngineVector3.scale(up, -1),
    });
    const turning: (ratio: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(carriedOut, finished);
    /*
     * Actual world grip-surface point and hand attitude, before inverse wrist
     * placement.
     */
    type GripFrame = Pick<IAutoMovieMotionHumanArmTarget.ITarget, GripFrame2>;
    const restPoint = prepareHumanArmTargetPoint(origin);
    function restAt(posture: IAutoMovieMotionHumanPosture): GripFrame {
      return {
        point: restPoint(posture),
        rotation: AutoMovieEngineQuaternion.multiply(
          humanFrameTurn(posture.yaw),
          origin.rotation,
        ),
      };
    }
    const swing: throwObjectSwing.ISwing = throwObjectSwing(body, side, style);
    const circle =
      style === "windmill"
        ? precisionThrow.prepareWindmill(frame, arm, chamber)
        : undefined;
    const chambering = prepareMotionClock(clock, "windup", "cocked").progress;
    const recovering = prepareMotionClock(clock, "recover", "end").progress;
    const followed = prepareMotionClock(
      clock,
      "release",
      "followThrough",
    ).linear;
    const jerk = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
    function grip(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): GripFrame {
      if (t < cockedAt) {
        const rest: GripFrame = restAt(posture);
        const ratio: number = chambering(t);
        return {
          point:
            circle === undefined
              ? swing.windup(posture, rest.point, chamber, ratio)
              : circle(rest.point, ratio),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(
            rest.rotation,
            cocking,
          )(ratio),
        };
      }
      if (t < carryStart)
        return {
          point: accelerateCurve((t - cockedAt) / accelerating),
          rotation: cocking,
        };
      const carried: number = t - releasedAt;
      // The carry: the hand's share of the launch held through the release,
      // turning with the lever.
      if (t < carryEnd)
        return {
          point: AutoMovieEngineVector3.add(
            release,
            AutoMovieEngineVector3.scale(velocity, carried),
          ),
          rotation:
            carried <= 0
              ? lever.rotation(carried)
              : AutoMovieEngineQuaternion.prepareSlerp(
                  lever.rotation(carried),
                  finished,
                )(jerk(followed(t))),
        };
      if (t < followedAt)
        return {
          point: followCurve((carried - throwObjectForm.CARRY) / following),
          rotation: turning(jerk(followed(t))),
        };
      const rest: GripFrame = restAt(posture);
      const ratio: number = recovering(t);
      return {
        point: AutoMovieEngineVector3.prepareLerp(finish, rest.point)(ratio),
        rotation: AutoMovieEngineQuaternion.prepareSlerp(
          finished,
          rest.rotation,
        )(ratio),
      };
    }
    const prop: string | undefined = context.params.prop;
    const gripOffset: IAutoMovieVector3 = {
      ...HumanHand.prepareOffset(body, side, "grip", "relaxed")().point,
    };
    const seat = preparePlaceHumanHandSurface(gripOffset);
    const fromWrist = prepareHumanArmTargetFromWrist(gripOffset);
    const bend = AutoMovieMotionHumanBend.prepareSolve({
      body,
      side,
      fallback: "hang",
    });
    function wristAt(
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanHand.IWrist {
      const g: GripFrame = grip(posture, t);
      return seat(g.point, g.rotation);
    }
    const throwing: IAutoMovieMotionHumanPrimitive = {
      channels: [`${side}Arm`, `${side}Hand`],
      start: 0,
      end: duration,

      // A thrown prop rides the hand until the release; an implement stays
      // in it throughout.
      contacts:
        implement === undefined
          ? throwObjectLaunch.held(prop, side, releasedAt / duration)
          : throwObjectLaunch.held(implement.prop, side, 1),
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const wrist: IAutoMovieMotionHumanHand.IWrist = wristAt(posture, t);
        const goal: IAutoMovieHumanLimbGoal = fromWrist(
          wrist,
          bend({ posture, ...wrist }),
        );
        const arm: IAutoMovieHumanLimbGoal = swing.elbow(posture, goal);
        return {
          ...posture,
          limbs: left
            ? { ...posture.limbs, leftArm: arm }
            : { ...posture.limbs, rightArm: arm },
        };
      },
    };

    // The trunk turns toward the throwing side in the windup, back square to
    // the line by the release and through to the other side by the finish,
    // ahead of the arm; it inclines forward from the cocking to the release
    // and rises again in the recovery.
    const turn: number = outward * throwObjectForm.TURN[style];
    const through: number = 0.6 * turn;
    const tilt: number = throwObjectForm.TILT[style];
    const away = clock.envelope(["windup", "cocked"], ["cocked", "release"]);
    const across = clock.envelope(
      ["release", "followThrough"],
      ["recover", "end"],
    );
    const incline = clock.envelope(["cocked", "release"], ["recover", "end"]);
    const trunkOf = throwObjectRelease.prepareTrunk();
    const trunk: IAutoMovieMotionHumanPrimitive = {
      channels:
        stance === undefined
          ? ["trunk"]
          : ["root", "trunk", "leftLeg", "rightLeg"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const degrees: number = turn * away(t) - through * across(t);
        const inclined: number = incline(t);
        const sunk: IAutoMovieMotionHumanPosture =
          stance?.(posture, inclined) ?? posture;
        return {
          ...sunk,
          joints: trunkOf(sunk.joints, degrees, tilt * inclined),
        };
      },
    };

    const asked: IAutoMovieMotionHumanThrowObjectParams["attitude"] =
      context.params.attitude;
    const attitude: IAutoMovieProjectile.IAttitude | undefined =
      asked?.kind !== "turns"
        ? asked
        : prop === undefined
          ? undefined
          : throwObjectLever.spin(context, side, prop, lever, target);
    const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base,
      clock,
      contact: "release",
      primitives: [trunk, throwing, ...throwObjectBalance(context, clock)],
    });
    return {
      ...composed,
      ...(style === "windmill"
        ? {
            events: [
              ...composed.events,
              { name: "windmillApex", ratio: cockedAt / (2 * duration) },
            ].sort((a, b): number => a.ratio - b.ratio),
          }
        : {}),
      ...(implement === undefined
        ? {}
        : { holds: [{ side, prop: implement.prop, start: 1 }] }),
      physicalWindow: { start: cockedAt, end: carryEnd },
      launch: {
        point: lever.point,
        velocity: lever.velocity,
        time: releasedAt,
        target,
      },
      // The prop leaves the lever's end with the support's velocity added
      //, turning as asked or at the act's chosen spin.
      launches: precisionThrow.launches(
        context,
        style,
        throwObjectLaunch.launches(prop, attitude, {
          point: lever.point,
          velocity: AutoMovieEngineVector3.add(
            lever.velocity,
            HumanSupportFrame.prepareAt(context)(context.offset + releasedAt)
              .velocity,
          ),
          time: releasedAt,
          target,
        }),
      ),
    };
  }

  /*
   * The cut once the follow-through ends.
   */
  function after(): IAutoMovieMotionHumanInterruptRow {
    return {
      window: { start: "followThrough", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    };
  }
}

/*
 * The alternatives of `GripFrame2`'s site.
 */
type GripFrame2 = "point" | "rotation";
