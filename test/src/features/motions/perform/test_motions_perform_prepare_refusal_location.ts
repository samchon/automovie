import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAudit,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAudit } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAudit";
import { HumanArmTrajectoryTerms } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryTerms";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPostureSource } from "../../../../../packages/motions/src/posture/internal/resolveHumanPostureSource";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";

/**
 * A refusal while preparing a wrist course locates the action that asks for it.
 *
 * Scenarios:
 *
 * 1. Hold a reachable world wrist goal across the turn event, its arm clear of
 *    the body.
 * 2. Ask for a disconnected wrist turn at that event, to a wrist goal whose arm
 *    is clear of the body too, while another action's location wraps the build.
 * 3. The turn leaves the held arm's elbow path, so its change of path is planned
 *    over the stretch about the event (`courseHumanElbowPath.laid`). The hand
 *    is asked at the held goal before the event and at the turned one after
 *    it, so the planned arm swings between them within the event's interval,
 *    and that swing carries the upper arm through the chest: the planner
 *    refuses on its region (`planHumanArmTrajectory`, a sweep inside a body).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes a held wrist course from a disconnected turn whose refusal passes through an outer location.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a performance over a stored body, reads its held hand on both sides of the event, audits both arms as clear of the body, and checks the physical refusal and its action identity for the disconnected course.
 * @evidence contracts/development/testing.md#independent-expectations The hold asks for one world point after acquisition. Both arms are clear (the generic audit reads no tangle on either held alone), so the refusal belongs to the turn, not to either goal. The failing action is the first continueWrist placed for actor, so the refusal belongs to that occurrence even inside reader.observe#3. The axis follows from the planner's documented readings: a sweep inside a body refuses on region, by its depth past the planner's tolerance.
 */
export async function test_motions_perform_prepare_refusal_location(): Promise<void> {
  const { state } = await standingPerformanceState();
  const performer = state.performers[0]!;
  const HELD: IArm = { upper: [100, 110, 0], lower: [90, 0, 0] };
  const TURNED: IArm = { upper: [-10, 0, 0], lower: [90, 0, -80] };
  function play(arm: IArm, turn?: IArm): AutoMovieMotionHumanPerformance {
    const law: IAutoMovieMotionHumanActionLaw = {
      name: "continueWrist",
      interrupts: {},
      plan(context) {
        function posed(at: IArm): IAutoMovieMotionHumanPosture {
          return {
            ...context.entry.posture,
            joints: {
              ...context.entry.posture.joints,
              rightUpperArm: at.upper,
              rightLowerArm: at.lower,
              rightHand: [0, 0, 0],
            },
            limbs: {},
          };
        }
        function goal(at: IArm): IAutoMovieHumanLimbGoal {
          const pose: IAutoMoviePose = resolveHumanPostureSource.assemble(
            context.body,
            posed(at),
          ).pose;
          const bones = poseBones(context.body, pose);
          const wrist = bones.get("rightHand")!;
          return {
            point: wrist.worldPosition,
            bend: bones.get("rightLowerArm")!.worldPosition,
            rotation: wrist.worldRotation,
          };
        }
        const base: IAutoMovieMotionHumanPosture = posed(arm);
        const held: IAutoMovieHumanLimbGoal = goal(arm);
        const turned: IAutoMovieHumanLimbGoal | undefined =
          turn === undefined ? undefined : goal(turn);
        return {
          duration: 1,
          events: [{ name: "turn", share: 0.5 }],
          contacts: [],
          posture: (seconds) =>
            seconds < 0.1
              ? base
              : {
                  ...base,
                  limbs: {
                    rightArm:
                      turned !== undefined && seconds >= 0.5 ? turned : held,
                  },
                },
        };
      },
    };
    return AutoMovieMotionHumanRefusal.located(
      { performer: "reader", act: "observe", instance: 3 },
      () =>
        new AutoMovieMotionHumanPerformance({
          seed: "prepare-refusal-location",
          performers: [performer],
          laws: [law],
          composition: {
            type: "intent",
            intent: { subject: performer.subject, capability: law.name },
          },
        }),
    );
  }
  function clear(arm: IArm): boolean {
    return AutoMovieMotionHumanAudit.run(
      play(arm),
      performer.subject,
      performer.body,
      { rate: 24 },
    ).findings.every(
      (finding: IAutoMovieMotionHumanAudit.IFinding): boolean =>
        finding.check !== "tangle",
    );
  }

  const held = play(HELD);
  function wrist(seconds: number) {
    return held.bones(performer.subject, seconds).get("rightHand")!
      .worldPosition;
  }
  TestValidator.predicate(
    "the same wrist point holds across the turn event",
    AutoMovieEngineVector3.distance(wrist(0.4), wrist(0.6)) <= 1e-6,
  );
  TestValidator.predicate(
    "both wrist goals hold their arm clear of the body",
    clear(HELD) && clear(TURNED),
  );
  try {
    play(HELD, TURNED);
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    TestValidator.equals(
      "the disconnected wrist course names its own placed action",
      [error.kind, error.axis, error.performer, error.act, error.instance],
      ["reach", "region", "actor", "continueWrist", 1],
    );
    TestValidator.predicate(
      "the turn's sweep lies inside a body past the planner's tolerance",
      typeof error.value === "number" &&
        error.value > HumanArmTrajectoryTerms.TOLERANCE,
    );
    return;
  }
  throw new Error("Expected the disconnected wrist course to refuse");
}

/**
 * A right arm's upper and lower joint angles, degrees.
 */
interface IArm {
  /**
   * The upper arm's flexion, abduction and twist.
   */
  upper: [number, number, number];

  /**
   * The forearm's flexion, abduction and twist.
   */
  lower: [number, number, number];
}
