import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareUnloadedFoot } from "../../carrier/internal/prepareUnloadedFoot";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { AquaticCrew } from "./AquaticCrew";
import { AquaticPosture } from "./AquaticPosture";
import { AquaticProp } from "./AquaticProp";
import { AquaticSailBounds } from "./AquaticSailBounds";

/*
 * The tack's posture by time: the crew crouched below the boom or standing back
 * up, each foot side-stepping across the cockpit, the leading foot toward the
 * side the pelvis travels, and bearing
 * on its ball through its swing (the forefoot rocker, Perry and Burnfield), the
 * pelvis carried across the deck, and each hand on its handle where the drives
 * put it, read from the trajectories the plan laid.
 *
 * Part of `AquaticSail.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `plan`.
 */
export function AquaticSailPosture(
  prepared: AquaticSailPosture.IPrepared,
): IAutoMovieMotionHumanActionPlan {
  const {
    duration,
    contacts,
    drives,
    leadStart,
    leadEnd,
    aborted,
    trailStart,
    trailEnd,
    deck,
    upright,
    body,
    initialSide,
    helm,
    hull,
    lead,
    trail,
    leadPulse,
    trailPulse,
    cross,
    clearance,
    hips,
    hipsAt,
    context,
    plants,
    legsAt,
    controls,
    carrier,
    shouldersAt,
  }: AquaticSailPosture.IPrepared = prepared;
  // Each control's grip, its place in the handles read together and the index
  // of the shoulder that holds it.
  const grips = controls.map((control, index: number) => ({
    ...control,
    grip: AquaticProp.prepareGrip(body, control.side),
    index,
    shoulder:
      control.side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm,
  }));
  const controlsAt: ReturnType<typeof AquaticProp.prepareContacts> =
    AquaticProp.prepareContacts(
      carrier,
      controls.map(
        (control: AquaticSailBounds.IControl): AquaticProp.IWanted => ({
          id: control.handle,
          kind: "handle",
        }),
      ),
    );
  const keyed: ReturnType<typeof AquaticPosture.prepareKey> =
    AquaticPosture.prepareKey(upright);
  const exercise = prepareExerciseKeyFrom(body);
  const turnFoot = prepareUnloadedFoot(body);
  const lowerPosture = prepareLowerHumanPosture(body)();
  const apply: ReturnType<typeof AquaticCrew.prepareApply> =
    AquaticCrew.prepareApply(context, hull);
  const gathering: ReturnType<typeof AquaticCrew.prepareSpan> =
    AquaticCrew.prepareSpan(0, AquaticSailBounds.HELM_IN);
  const leading: ReturnType<typeof AquaticCrew.prepareSpan> =
    AquaticCrew.prepareSpan(leadStart, leadEnd);
  const trailing: ReturnType<typeof AquaticCrew.prepareSpan> =
    AquaticCrew.prepareSpan(trailStart, trailEnd);
  const standing: ReturnType<typeof AquaticCrew.prepareSpan> =
    AquaticCrew.prepareSpan(trailEnd, 0.98);
  const balls: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {
    left: prepareHumanFootOffset(body, "left", "ball")(),
    right: prepareHumanFootOffset(body, "right", "ball")(),
  };
  const mtps: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {
    left: prepareHumanFootOffset(body, "left", "mtp")(),
    right: prepareHumanFootOffset(body, "right", "mtp")(),
  };
  const bearing: Readonly<
    Record<AutoMovieHumanSide, readonly IAutoMovieMotionHumanContactWindow[]>
  > = {
    left: plants.filter(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === "leftFoot",
    ),
    right: plants.filter(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === "rightFoot",
    ),
  };
  function prepareBearing(
    windows: readonly IAutoMovieMotionHumanContactWindow[],
  ): (ratio: number) => IAutoMovieMotionHumanContactWindow | undefined {
    const index = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      windows.length,
      (i) => windows[i]!.end,
    );
    return (ratio: number): IAutoMovieMotionHumanContactWindow | undefined => {
      const window = windows[index(ratio)];
      return window !== undefined && window.start <= ratio ? window : undefined;
    };
  }
  const bearingAt = {
    left: prepareBearing(bearing.left),
    right: prepareBearing(bearing.right),
  };
  // How near a foot is to a lift or a landing, over `AquaticSailBounds.EASE`.
  function near(t: number): number {
    return 1 - Math.min(1, Math.max(0, t) / AquaticSailBounds.EASE);
  }
  const leadBase: IAutoMovieVector3 = hull.feet[lead];
  const trailBase: IAutoMovieVector3 = hull.feet[trail];
  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const asked = grips.filter(
      (control): boolean =>
        channels === undefined ||
        channels.includes(control.side === "left" ? "leftArm" : "rightArm"),
    );
    return (t: number): IAutoMovieMotionHumanPosture => {
      t = Math.max(0, Math.min(duration, t));
      const u: number = t / duration;
      const first: number = leading(u);
      const second: number = trailing(u);
      const stride: number = aborted ? first - second : (first + second) / 2;
      // Sailors on a dinghy's own cockpit floor stay crouched below the
      // boom after the maneuver; on a generic hull they stand back up.
      const lower: number = gathering(u) * (deck ? 1 : 1 - standing(u));
      // A sailor holding a control ducks by the knees and keeps the trunk
      // over the hips. Its hand holds the control beside the hip
      // (`AquaticSailBounds.HAND_FORE`), as on a tiller extension hinged
      // behind it, and a fist round that fore-and-aft line needs the forearm
      // across it, under a shoulder above the hip. A crouch that leans the
      // trunk forward leaves the hand behind the shoulder, where the wrist
      // cannot turn onto the line.
      const trunk: IAutoMovieMotionHumanPosture = keyed(
        exercise(
          {
            pitch: 9 + (controls.length === 0 ? 28 : 0) * lower,
            roll: initialSide * (9 - 18 * stride),
            spine: [9 * lower, 0, (helm ? 20 : 10) * stride],
            neck: -12 * lower,
          },
          {
            hip: 23 + 60 * lower,
            knee: 28 + 75 * lower,
            shoulder: 36,
            raise: 28,
            elbow: 65,
          },
        ),
      );
      const leadX: number = aborted ? first - second : first;
      const trailX: number = aborted ? 0 : second;
      const leadSwing: number = leadPulse(u) + (aborted ? trailPulse(u) : 0);
      const trailSwing: number = aborted ? 0 : trailPulse(u);
      // Both feet cross the cockpit by the same `cross`, the leading foot
      // first toward the side the pelvis travels, so neither swing passes
      // the standing foot (`AquaticSail.plan`).
      const footA: IAutoMovieVector3 = {
        ...leadBase,
        x: leadBase.x + cross * leadX,
        y: leadBase.y + clearance * leadSwing,
      };
      const footB: IAutoMovieVector3 = {
        ...trailBase,
        x: trailBase.x + cross * trailX,
        y: trailBase.y + clearance * trailSwing,
      };
      const carriedHips: IAutoMovieVector3 = {
        ...hips,
        x: hips.x + cross * (aborted ? 0.48 : 1) * stride,
        y: hips.y - body.measure.stature * AquaticSailBounds.CROUCH * lower,
      };
      // The pelvis crosses the deck. Counter the offset from rotating the
      // floor-origin rig to duck, so pitch and yaw do not move it off that path.
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        hipsAt(trunk)[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        trunk.root,
      );
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        carriedHips,
        AutoMovieEngineQuaternion.rotateVector(hull.inverse, offset),
      );
      let posture: IAutoMovieMotionHumanPosture = apply(
        t,
        trunk,
        root,
        lead === "left" ? footA : footB,
        lead === "right" ? footA : footB,
      );
      if (deck) {
        // On a deck the forefoot bears, as on a crouched dinghy stance;
        // a foot is planted while its bearing window is open.
        for (const side of ["left", "right"] as const) {
          const window: IAutoMovieMotionHumanContactWindow | undefined =
            bearingAt[side](u);
          // The foot bears on its ball through its swing, so it leaves and
          // meets the deck without a jump. Unloaded, it
          // turns toes down as far as its ankle would otherwise dorsiflex
          // past a weightless ankle's limit. The heel rises into that turn
          // over the last `EASE` of a plant before a lift and lowers out
          // of it over the first `EASE` after a landing, as weight leaves
          // and returns to the foot.
          const weight: number =
            window === undefined
              ? 1
              : Math.max(
                  window.end < 1 ? near((window.end - u) * duration) : 0,
                  window.start > 0 ? near((u - window.start) * duration) : 0,
                );
          const mtp: IAutoMovieVector3 = mtps[side];
          const goal: IAutoMovieHumanLimbGoal = {
            ...(side === "left"
              ? posture.limbs.leftLeg
              : posture.limbs.rightLeg)!,
            contact: balls[side],
            planted: window !== undefined,
          };
          if (weight === 0 || goal.rotation === undefined) {
            if (side === "left") posture.limbs.leftLeg = goal;
            else posture.limbs.rightLeg = goal;
            continue;
          }
          const turned: IAutoMovieHumanLimbGoal = turnFoot(
            legsAt(posture)[
              side === "left"
                ? AutoMovieEngineBoneIndex.leftUpperLeg
                : AutoMovieEngineBoneIndex.rightUpperLeg
            ]!.worldPosition,
            goal,
            weight,
          );
          // The heel rises about the toes' joint, which stays where the
          // flat foot puts it, and the toes extend at it by as much as the
          // foot turned, so they stay flat and still on the deck: the
          // forefoot rocker (Perry and Burnfield). The ankle and the
          // knee's hint move instead.
          const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            AutoMovieEngineQuaternion.rotateVector(goal.rotation, mtp),
            AutoMovieEngineQuaternion.rotateVector(turned.rotation!, mtp),
          );
          const toes: readonly [number, number, number] = [
            Math.max(
              0,
              humanFootPitch(goal.rotation) - humanFootPitch(turned.rotation!),
            ),
            0,
            0,
          ];
          posture.joints =
            side === "left"
              ? { ...posture.joints, leftToes: toes }
              : { ...posture.joints, rightToes: toes };
          const rocked: IAutoMovieHumanLimbGoal = {
            ...turned,
            point: AutoMovieEngineVector3.add(turned.point, shift),
            ...(turned.bend === undefined
              ? {}
              : { bend: AutoMovieEngineVector3.add(turned.bend, shift) }),
          };
          if (side === "left") posture.limbs.leftLeg = rocked;
          else posture.limbs.rightLeg = rocked;
        }
        posture = lowerPosture(posture);
      }
      // Only an arm asked for reads its handle: once the arm is traced, the
      // displayed posture asks for every channel but it.
      if (asked.length !== 0) {
        // Pose the rig at this instant's own drive travels, so the hands
        // meet the handles where the drives put them.
        let travels: Record<string, number> | undefined;
        if (drives.length !== 0) {
          travels = {};
          for (const drive of drives)
            travels[drive.articulation] = drive.travel(t);
        }
        // Each hand's goal is the handle where the drives put it; the arm's
        // trajectory to it and along it is planned once (`trajectoryArmGoal`).
        const live: AquaticProp.IContact[] = controlsAt(
          context.offset + t,
          travels,
        );
        const shoulders: IAutoMovieResolvedBones = shouldersAt(posture);
        for (const control of asked) {
          const placed: AquaticProp.IContact = live[control.index]!;
          const goal: IAutoMovieHumanLimbGoal = control.grip.hold(
            posture,
            placed.world,
            {
              shoulder: shoulders[control.shoulder]!.worldPosition,
              length: placed.affordance.length ?? 0,
            },
          );
          if (control.side === "left") posture.limbs.leftArm = goal;
          else posture.limbs.rightArm = goal;
        }
      }
      return posture;
    };
  }
  return {
    end: duration,
    contacts,
    drives,
    events: [
      { name: "helmIn", time: AquaticSailBounds.HELM_IN * duration },
      { name: "leadLift", time: leadStart * duration },
      { name: "leadPlant", time: leadEnd * duration },
      { name: aborted ? "abort" : "trailLift", time: trailStart * duration },
      { name: "settle", time: trailEnd * duration },
      { name: "relax", time: duration },
    ],
    posture: preparePosture(),
    preparePosture,
  };
}

/*
 * The `plan` of `AquaticSail.plan`, built from what that plan prepared.
 */
export namespace AquaticSailPosture {
  /*
   * What `AquaticSail.plan` prepared for its `plan`.
   */
  export interface IPrepared {
    /*
     * The `duration` `AquaticSail.plan` prepared.
     */
    duration: number;

    /*
     * The `contacts` `AquaticSail.plan` prepared.
     */
    contacts: IAutoMovieMotionHumanContactWindow[];

    /*
     * The `drives` `AquaticSail.plan` prepared.
     */
    drives: IAutoMovieMotionPropDrive[];

    /*
     * The `leadStart` `AquaticSail.plan` prepared.
     */
    leadStart: number;

    /*
     * The `leadEnd` `AquaticSail.plan` prepared.
     */
    leadEnd: number;

    /*
     * The `aborted` `AquaticSail.plan` prepared.
     */
    aborted: boolean;

    /*
     * The `trailStart` `AquaticSail.plan` prepared.
     */
    trailStart: number;

    /*
     * The `trailEnd` `AquaticSail.plan` prepared.
     */
    trailEnd: number;

    /*
     * The `deck` `AquaticSail.plan` prepared.
     */
    deck: boolean;

    /*
     * The `upright` `AquaticSail.plan` prepared.
     */
    upright: IAutoMovieMotionHumanPosture;

    /*
     * The `body` `AquaticSail.plan` prepared.
     */
    body: AquaticPosture.Context["body"];

    /*
     * The `initialSide` `AquaticSail.plan` prepared.
     */
    initialSide: number;

    /*
     * The `helm` `AquaticSail.plan` prepared.
     */
    helm: boolean;

    /*
     * The `hull` `AquaticSail.plan` prepared.
     */
    hull: AquaticCrew.IHull;

    /*
     * The `lead` `AquaticSail.plan` prepared.
     */
    lead: AutoMovieHumanSide;

    /*
     * The `trail` `AquaticSail.plan` prepared.
     */
    trail: AutoMovieHumanSide;

    /*
     * The leading ankle's clearance pulse between release and replant,
     * `AquaticSail`'s `prepareSwing` over the leading step, at a ratio.
     */
    leadPulse: (u: number) => number;

    /*
     * The trailing ankle's clearance pulse over the trailing step, at a
     * ratio.
     */
    trailPulse: (u: number) => number;

    /*
     * The `cross` `AquaticSail.plan` prepared.
     */
    cross: number;

    /*
     * The `clearance` `AquaticSail.plan` prepared.
     */
    clearance: number;

    /*
     * The `hips` `AquaticSail.plan` prepared.
     */
    hips: IAutoMovieVector3;

    /*
     * The `hipsAt` `AquaticSail.plan` prepared.
     */
    hipsAt: ReturnType<typeof AquaticPosture.markers>;

    /*
     * The `context` `AquaticSail.plan` prepared.
     */
    context: AquaticPosture.Context;

    /*
     * The `plants` `AquaticSail.plan` prepared.
     */
    plants: IAutoMovieMotionHumanContactWindow[];

    /*
     * The `legsAt` `AquaticSail.plan` prepared.
     */
    legsAt: ReturnType<typeof AquaticPosture.markers>;

    /*
     * The `controls` `AquaticSail.plan` prepared.
     */
    controls: readonly AquaticSailBounds.IControl[];

    /*
     * The `carrier` `AquaticSail.plan` prepared.
     */
    carrier: IAutoMovieMotionHumanPropReader;

    /*
     * The `shouldersAt` `AquaticSail.plan` prepared.
     */
    shouldersAt: ReturnType<typeof AquaticPosture.markers>;
  }
}
