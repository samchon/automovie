import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanLimits } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanAuditHeldSole } from "../floor-contact-audit/prepareHumanAuditHeldSole";
import { prepareHumanGroundFrame } from "../floor-contact-audit/prepareHumanGroundFrame";
import { prepareReadHumanStanceObservation } from "../foot-support/prepareReadHumanStanceObservation";
import type { prepareFitHumanFixedWrist } from "../hand-kinematics/prepareFitHumanFixedWrist";
import { HUMAN_MOTION_AUDIT_LIMITS } from "../human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { contactWindowSocket } from "../law/contactWindowSocket";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareHumanLegPlantTrack } from "../prepared-tracks/prepareHumanLegPlantTrack";
import { prepareReachDepth } from "../reach/prepareReachDepth";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { influenceKeyTimes } from "../trunk-authoring/influenceKeyTimes";
import { prepareHumanTrunkInfluence } from "../trunk-authoring/prepareHumanTrunkInfluence";
import { prepareHumanTrunkStanceKeys } from "../trunk-authoring/prepareHumanTrunkStanceKeys";
import { prepareHumanTrunkCrouchCandidate } from "../trunk-crouch/prepareHumanTrunkCrouchCandidate";
import { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import { prepareHumanTrunkCrouchShares } from "../trunk-crouch/prepareHumanTrunkCrouchShares";
import { humanTrunkPoseKneeInclineReach } from "../trunk-pose/humanTrunkPoseKneeInclineReach";
import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseKneeAngles } from "../trunk-pose/prepareHumanTrunkPoseKneeAngles";
import { prepareHumanTrunkPoseKneeLegs } from "../trunk-pose/prepareHumanTrunkPoseKneeLegs";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import { observeHumanReach } from "./observeHumanReach";
import type { IPlant } from "./prepare-fixed-human-reach-lower/IPlant";
import { prepareCheckHumanReach } from "./prepareCheckHumanReach";

/**
 * First intersect arm and planted-leg descent intervals at each pitch. A
 * wrist attitude can still demand a flat-heel knee crouch. Its shank and
 * thigh tilts move the hips together over the declared foot plants. Test
 * flexion and inclination in increasing order within the crouch's domain,
 * since an attitude may be admitted only inside that domain. The first
 * admitted pose supplies the same crouch command and clock to the reach.
 */
export function prepareFixedHumanReachLower(
  context: IAutoMovieMotionHumanActionContext,
  side: "left" | "right",
  wrist: ReturnType<typeof prepareFitHumanFixedWrist>,
): (
  window: Omit<
    IAutoMovieMotionHumanTrunk.ICrouch<string>,
    "back" | "depth" | "legs" | "pitch"
  >,
  time: number,
  baseTime: number,
  reach: number,
  read: HumanReachTrajectoryRead,
  fixedPoint: IAutoMovieVector3 | undefined,
  placed: readonly AutoMovieHumanSide[],
) => IAutoMovieResult<IAutoMovieMotionHumanPreparedPart | undefined, IAutoMovieMotionError, null> {
  const { body, entry } = context;
  const assemble = prepareAssembleHumanPosture(body);
  const check = prepareCheckHumanReach(body, `${side}Arm`);
  return (window, time, baseTime, reach, read, point, placed) => {
    const fixedPoint = point ?? read.fixed?.point;
    if (entry.base.kind !== "standing")
      return { success: true, value: undefined };
    const shown = body.poseResolution.resolveMap(entry.pose);
    const support = new Map<"leftLeg" | "rightLeg", IPlant>();
    for (const foot of ["left", "right"] as const) {
      const contact = entry.supports.find(
        ({ part, kind }) => part === `${foot}Foot` && kind === "plant",
      );
      if (contact?.support.kind !== "ground")
        return { success: true, value: undefined };
      const local = AutoMovieCoreRigidTransform.prepareLocalPoint(
        prepareHumanGroundFrame(contact.support),
      );
      const height = (point: IAutoMovieVector3): number => local(point).y;
      const entered = prepareHumanAuditHeldSole(
        body,
        foot,
        contact.socket,
        height,
      )(shown);
      const declared = contactWindowSocket(contact.socket);
      const named = entered.key === "contact" ? undefined : entered.key;
      const held = prepareHumanAuditHeldSole(
        body,
        foot,
        contact.socket ?? named,
        height,
      );
      const offset =
        named === undefined
          ? undefined
          : prepareHumanFootOffset(body, foot, named);
      const socket = (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieVector3 =>
        declared?.type === "point"
          ? declared.point
          : offset!(posture.joints[`${foot}Toes`]?.[0]);
      const anchor = local(entered.point);
      const sole = AutoMovieMotionHumanFoot.prepareDisplayedSockets(body, foot);
      const holds = (bones: IAutoMovieResolvedBones): boolean => {
        const point = local(held(bones).point);
        return (
          Math.hypot(point.x - anchor.x, point.z - anchor.z) <=
            HUMAN_MOTION_AUDIT_LIMITS.slip &&
          Math.abs(point.y) <= HUMAN_MOTION_AUDIT_LIMITS.lift &&
          sole(bones).every(
            ({ point }) =>
              local(point).y >= -HUMAN_MOTION_AUDIT_LIMITS.floor,
          )
        );
      };
      support.set(`${foot}Leg`, { anchor: entered.point, socket, holds });
    }
    const ankle = AutoMovieMotionHumanDefaults.number(context, {
      key: "crouch.ankle",
    });
    const angles = prepareHumanTrunkPoseKneeAngles(
      ankle.value,
      "depth.degrees",
    );
    const neutral: ReturnType<typeof angles> = angles(
      0,
      0,
      context.offset + time,
    );
    if (!neutral.success) return neutral;
    const { hipRange, dorsiflexion }: typeof neutral.value = neutral.value;
    const joints = AutoMovieMotionHumanLimits.of(context).joints;
    const kneeLimit = Math.min(
      hipRange + dorsiflexion,
      joints.leftLowerLeg?.flexion.maximum ?? Infinity,
      joints.rightLowerLeg?.flexion.maximum ?? Infinity,
    );
    const pitchLimit = humanTrunkPoseKneeInclineReach();
    const step = AutoMovieCoreFilmTolerance.SITE_ATTITUDE;
    const pitches = Array.from(
      { length: Math.floor(pitchLimit / step) + 1 },
      (_, index) => index * step,
    );
    if (pitches.at(-1) !== pitchLimit) pitches.push(pitchLimit);
    type Leg = "leftLeg" | "rightLeg";
    type ICheck = IAutoMovieResult<ReadonlySet<Leg> | undefined, IAutoMovieMotionError, null>;
    const warnings: IAutoMovieMotionError[] = [...(neutral.warnings ?? [])];
    function beneath(
      part: IAutoMovieMotionHumanPreparedPart,
    ): ReturnType<typeof prepareHumanBeneathObservation> {
      return prepareHumanBeneathObservation({
        ...context,
        beneath: [...(context.beneath ?? []), part],
      });
    }
    function evaluate(part: IAutoMovieMotionHumanPreparedPart): ICheck {
      const posed: ReturnType<typeof beneath> = beneath(part);
      const carried: ReturnType<typeof posed> = posed(baseTime);
      if (!carried.success) return carried;
      warnings.push(...(carried.warnings ?? []));
      const goal: ReturnType<NonNullable<typeof read.observe>> = observeHumanReach(
        read,
        carried.value,
        time,
      );
      if (!goal.success) return goal;
      warnings.push(...(goal.warnings ?? []));
      if (check(carried.value, goal.value.point).distance > reach)
        return { success: true, value: undefined };
      const pose: ReturnType<typeof assemble>["pose"] = assemble(
        carried.value,
      ).pose;
      context.work?.({
        kind: "fit",
        operation: "fitHumanLimb",
        command: "AutoMovieMotionHumanReach.arm",
      });
      const checked: ReturnType<typeof wrist> = wrist(
        pose,
        goal.value,
        placed,
        context.offset + time,
      );
      if (!checked.success) return checked;
      warnings.push(...(checked.warnings ?? []));
      if (!checked.value.held) return { success: true, value: undefined };
      const lifted: Set<Leg> = new Set();
      const times: Set<number> = new Set([baseTime]);
      const legs: IAutoMovieMotionHumanPreparedLimb[] = [];
      for (const track of part.tracks) {
        if (
          track.type !== "limb" ||
          (track.limb !== "leftLeg" &&
          track.limb !== "rightLeg")
        )
          continue;
        legs.push(track);
        for (const t of [...track.position.times, ...readHumanAuditSampleTimes(
          track.start, track.end, 1 / HUMAN_ARM_TRAJECTORY_STEP,
        )]) times.add(humanOutgoingTrackSecond(t, track.end));
      }
      for (const at of times) {
        const shown: ReturnType<typeof posed> = at === baseTime
          ? carried
          : posed(at);
        if (!shown.success) return shown;
        if (at !== baseTime) warnings.push(...(shown.warnings ?? []));
        const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
          at === baseTime ? pose : assemble(shown.value).pose,
        );
        for (const leg of legs) {
          if (leg.limb !== "leftLeg" && leg.limb !== "rightLeg") continue;
          if (!support.get(leg.limb)!.holds(bones)) lifted.add(leg.limb);
        }
        if (lifted.size === legs.length) break;
      }
      return { success: true, value: lifted };
    }
    // Pre-read stance and crouch timing once so unreachable (knee, pitch)
    // pairs are pruned in closed form before constructing any crouch tracks.
    let prefilter:
      | {
          readonly influence: IAutoMovieMotionInfluence;
          readonly peaks: { readonly ankle: number; readonly pelvis: number };
          readonly standing: IAutoMovieMotionHumanPosture;
          readonly basePosture: IAutoMovieMotionHumanPosture;
        }
      | undefined;
    if (fixedPoint !== undefined) {
      const timed = prepareHumanTrunkInfluence(context, {
        ...window,
        depth: { type: "knee", degrees: step, heels: "flat" },
        pitch: 0,
      });
      if (timed.success) {
        const stanceRead = prepareReadHumanStanceObservation(context, window.phases.end)(
          timed.value.influence.start,
        );
        const baseRead = prepareHumanBeneathObservation(context)(baseTime);
        if (stanceRead.success && baseRead.success) {
          const anklePeak = AutoMovieMotionHumanDefaults.number(context, {
            key: "crouch.anklePeak",
          });
          const pelvisPeak = AutoMovieMotionHumanDefaults.number(context, {
            key: "crouch.pelvisPeak",
          });
          prefilter = {
            influence: timed.value.influence,
            peaks: { ankle: anklePeak.value, pelvis: pelvisPeak.value },
            standing: stanceRead.value,
            basePosture: baseRead.value,
          };
        }
      }
    }
    const reachMargin: number = reach + AutoMovieCoreFilmTolerance.REFINEMENT;
    type Depth = IAutoMovieMotionHumanTrunk.ICrouch<string>["depth"];
    function* candidates(): Generator<{ depth: Depth; pitch: number }> {
      if (prefilter !== undefined && fixedPoint !== undefined) {
        const { influence, standing, basePosture } = prefilter;
        const measured = check(basePosture, fixedPoint);
        if (measured.distance > reach) {
          const stance = prepareReadHumanStanceObservation(
            context,
            window.phases.end,
          );
          const keys = prepareHumanTrunkStanceKeys(
            influenceKeyTimes(influence, false),
            stance,
            influence.start,
            standing,
            (pose) => pose,
          );
          if (keys.success) {
            const base = prepareHumanTrunkPoseCrouch(
              { body, standing, depth: 0, pitch: 0, back: 0 },
              null,
            );
            const solve = prepareReachDepth(
              influence,
              keys.value,
              [
                {
                  baseTime,
                  posture: basePosture,
                  gap: {
                    shoulder: measured.root,
                    target: fixedPoint,
                    reach,
                    pivot: basePosture.root,
                  },
                },
              ],
              check,
              prepareHumanTrunkCrouchRoom(body, base.legs),
            );
            for (const pitch of pitches) {
              const depth = solve(
                (drop) => ({ ...base, depth: drop, pitch }),
                false,
              );
              if (depth !== null) yield { depth, pitch };
            }
          }
        }
      }
      // Vertical translation cannot encode a knee's forward arc or promise
      // wrist attitude. Retain the independently fitted knee path for these
      // cases, and observe posture-dependent targets on the actual tracks.
      const shares = prefilter === undefined
        ? undefined
        : prepareHumanTrunkCrouchShares(prefilter.influence, prefilter.peaks)(
            baseTime,
          );
      for (let knee = step; knee < kneeLimit; knee += step) {
        let atPitch: ((pitch: number) => IAutoMovieMotionHumanPosture) | undefined;
        if (prefilter !== undefined && shares !== undefined) {
          const bent = angles(
            knee,
            0,
            context.offset + prefilter.influence.start + prefilter.influence.rise,
          );
          if (!bent.success) continue;
          atPitch = prepareHumanTrunkPoseKneeLegs({
            body,
            yaw: prefilter.standing.yaw,
            heel: 0,
            dorsiflexion: bent.value.dorsiflexion,
            shankTilt: bent.value.shankTilt,
            thighTilt: bent.value.thighTilt,
            standing: prefilter.standing,
          })(prefilter.basePosture, shares);
        }
        for (const pitch of pitches) {
          if (atPitch !== undefined && fixedPoint !== undefined &&
              check(atPitch(pitch), fixedPoint).distance > reachMargin) continue;
          yield {
            depth: { type: "knee", degrees: knee, heels: "flat" },
            pitch,
          };
        }
      }
    }
    for (const { depth, pitch } of candidates()) {
      const fitted = prepareHumanTrunkCrouchCandidate(context, {
        ...window,
        depth,
        pitch,
      });
      warnings.push(...(fitted.warnings ?? []));
      if (!fitted.success) continue;
      // A fixed external wrist cannot follow the shoulder. The root and
      // trunk tracks already determine that shoulder exactly. Closing the
      // planted legs changes neither end of the reach triangle.
      if (fixedPoint !== undefined) {
        const trunk: ReturnType<typeof beneath> = beneath(fitted.value.trunk);
        const sample: ReturnType<typeof trunk> = trunk(baseTime);
        if (sample.success && check(sample.value, fixedPoint).distance > reach) {
          warnings.push(...(sample.warnings ?? []));
          continue;
        }
      }
      const part: IAutoMovieMotionHumanPreparedPart = fitted.value.complete();
      const inspected: ICheck = evaluate(part);
      if (!inspected.success)
        return withContactWarnings(inspected, { warnings });
      if (inspected.value === undefined) continue;
      if (inspected.value.size === 0)
        return withContactWarnings({ success: true, value: part }, { warnings });
      const trunk: ReturnType<typeof beneath> = beneath({
        ...part,
        tracks: part.tracks.filter(
          (track: IAutoMovieMotionHumanPreparedTrack): boolean => track.type !== "limb",
        ),
      });
      const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
      for (const track of part.tracks) {
        if (track.type !== "limb" || (track.limb !== "leftLeg" &&
          track.limb !== "rightLeg") ||
            !inspected.value.has(track.limb)) {
          tracks.push(track);
          continue;
        }
        const { anchor, socket }: IPlant = support.get(track.limb)!;
        const replanted: ReturnType<typeof prepareHumanLegPlantTrack> =
          prepareHumanLegPlantTrack(body, track, trunk, anchor, socket);
        if (!replanted.success)
          return withContactWarnings(replanted, { warnings });
        warnings.push(...(replanted.warnings ?? []));
        tracks.push(replanted.value);
      }
      const corrected: IAutoMovieMotionHumanPreparedPart = {
        ...part,
        tracks,
      };
      const verified: ICheck = evaluate(corrected);
      if (!verified.success) return withContactWarnings(verified, { warnings });
      if (verified.value?.size === 0)
        return withContactWarnings({ success: true, value: corrected }, { warnings });
    }
    return withContactWarnings(
      { success: true, value: undefined },
      { warnings },
    );
  };
}
