import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { locateHumanFrameFailure } from "../../reference-frames/locateHumanFrameFailure";
import { planTracedStrikingBlade } from "../../striking-blade/planTracedStrikingBlade";
import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import { prepareStrikingHeldHand } from "../../striking-held/prepareStrikingHeldHand";
import { prepareStrikingReachMiss } from "../../striking-held/prepareStrikingReachMiss";
import { prepareStrikingRollHand } from "../../striking-held/prepareStrikingRollHand";
import { readStrikingHeldInterrupts } from "../../striking-held/readStrikingHeldInterrupts";
import { readStrikingRecoveryFactor } from "../../striking-timing/readStrikingRecoveryFactor";
import type { IStagedBladeLaw } from "../../weapon/IStagedBladeLaw";
import { HUMAN_SWORD_GUARD_GUARDS } from "./HUMAN_SWORD_GUARD_GUARDS";
import { humanSwordHeld } from "./humanSwordHeld";
import { humanSwordSetup } from "./humanSwordSetup";
import { humanSwordTimingSetting } from "./humanSwordTimingSetting";
import { prepareStagedPhrase } from "./prepareStagedPhrase";

/**
 * Take a guard and hold it: the hilt reaches the guard's place after the
 * setting time (`stroke`) and stays to the end.
 */
export const humanSwordGuardGuard: IStagedBladeLaw<IAutoMovieMotionHumanSwordGuard.IParams> =
  {
    name: "swordGuard",
    interrupts: readStrikingHeldInterrupts(0),
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordGuard.IParams>,
    ): ReturnType<typeof humanSwordSetup> => humanSwordSetup(context, (
      s: IAutoMovieMotionHumanSword.ISetup,
    ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> => {
      const set: number = 0.5 * readStrikingRecoveryFactor(context.skill);
      const length: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
        "duration", context.params.duration ?? 1,
        { kind: "range", minimum: 0, maximum: null, unit: "s" },
      );
      if (!length.success)
        return locateHumanFrameFailure(length, context.subject, context.offset);
      const duration: number = Math.max(set, length.value);
      const row: (typeof HUMAN_SWORD_GUARD_GUARDS)[IAutoMovieMotionHumanSwordGuard.Guard] =
        HUMAN_SWORD_GUARD_GUARDS[context.params.guard ?? "middle"];
      // Two-handed guards bypass the one-handed family advance search and place
      // the supporting hand lower along the hilt; keep low/middle hilts clear
      // in front of the trunk and hips so neither forearm nor hand clips.
      const hiltParts: IAutoMovieMotionHumanSword.IParts =
        s.support !== null && row.hilt.up < 0 && row.hilt.forward < 0.52
          ? { ...row.hilt, forward: 0.52 }
          : row.hilt;
      const hilt: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        s.shoulder,
        AutoMovieCoreVector3.scale(s.world(hiltParts), s.arm),
      );
      const forward: IAutoMovieVector3 = s.world({
        out: 0,
        up: 0,
        forward: 1,
      });
      // The guard's pose with the hilt stood `advance` forward of its row.
      // Keep the authored edge roll when the grip reaches it within the held
      // tool bound; otherwise keep the guard's exact blade line and choose the
      // least-strained roll about that axis that the wrist physically holds.
      const authored: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        prepareStrikingHeldHand(
          s.tool,
          s.tool.length,
          s.world(row.point),
          s.world(row.edge),
        )(hilt);
      const miss: ReturnType<typeof prepareStrikingReachMiss> =
        prepareStrikingReachMiss(context, s.tool, s.tool.length);
      const basePose: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        miss(authored, context.entry.posture) <= STRIKING_ROLL_LIMITS.MISS
          ? authored
          : prepareStrikingRollHand(
              context,
              s.tool,
              s.tool.length,
              s.world(row.point),
              0,
            )(hilt, context.entry.posture);
      function posed(
        advance: number,
      ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
        return advance === 0
          ? basePose
          : {
              point: AutoMovieCoreVector3.addScaled(
                basePose.point,
                forward,
                advance,
              ),
              rotation: basePose.rotation,
            };
      }
      const pose: IAutoMovieMotionHumanStrikingHeld.IHandFrame = basePose;
      // The row places the hilt in arm lengths from the shoulder, which
      // knows nothing of the trunk's girth: on a deep trunk its fist lies in
      // the belly. The hilt keeps its row, and the guard admits it stood
      // forward of it, from the row itself as far as the arm reaches: the
      // far root of |hilt + forward d - shoulder| = arm. The arm planner
      // chooses how far, the nearest the row it admits (the stroke's
      // `family`).
      const from: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        hilt,
        s.shoulder,
      );
      const along: number = AutoMovieCoreVector3.dot(from, forward);
      const reach: number =
        -along +
        Math.sqrt(
          along * along -
            AutoMovieCoreVector3.dot(from, from) +
            s.arm * s.arm,
        );
      const entered: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
        humanSwordHeld(context, s.tool.side);
      // The arm sets from its entry hold to the guard over its own travel
      // there, the hand's or the elbow's, as one admitted trajectory
      // (`planTracedStrikingBlade`).
      const phrase: ReturnType<typeof prepareStagedPhrase> = prepareStagedPhrase(context, {
        prepare: set,
        attack: 0,
        hold: duration - set,
        retract: 0,
      });
      if (!phrase.success) return phrase;
      const planned: ReturnType<typeof planTracedStrikingBlade> = planTracedStrikingBlade(
        context,
        {
          tool: s.tool,
          clock: phrase.value,
          path: (): IAutoMovieMotionHumanStrikingHeld.IHandFrame => pose,
          family: {
            key: `swordGuard:${s.tool.side}`,
            axes: [
              {
                from: 0,
                to: reach,
                resolution: Math.max(
                  0.015,
                  HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
                ),
                unit: "m",
              },
            ],
            path: (
              values: readonly number[],
            ): (() => IAutoMovieMotionHumanStrikingHeld.IHandFrame) => {
              const stood: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
                posed(values[0]!);
              return (): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
                stood;
            },
          },
          back: s.tool.length,
          support: s.support,
          advance: "none",
          line: forward,
          stay: true,
          stop: 1,
        },
        humanSwordTimingSetting(
          context,
          s.tool,
          entered,
          pose,
          pose,
          context.entry.posture,
        ),
      );
      return withContactWarnings(planned, phrase);
    }),
  };
