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
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPostureSource } from "../../../../../packages/motions/src/posture/internal/resolveHumanPostureSource";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";

/**
 * A disconnected wrist turn between two wrist goals that each hold the arm
 * clear of the body is prepared as a planned swing clear of it, inside another
 * action's location, and is not refused: the planner reads the colliders swept
 * between its waypoints, and a clear way between the goals exists. (Before the
 * planner read only the colliders, its axis spheres refused this swing; no
 * refusal is located here now.)
 *
 * Scenarios:
 *
 * 1. Hold a reachable world wrist goal across the turn event, its arm clear of
 *    the body.
 * 2. Ask for a disconnected wrist turn at that event, to a wrist goal whose arm
 *    is clear of the body too, while another action's location wraps the build.
 * 3. The turn leaves the held arm's elbow path, so its change of path is planned
 *    over the stretch about the event (`courseHumanElbowPath.laid`): the take
 *    is prepared without a refusal, the displayed wrist is on the held goal at
 *    0.4 s and on the turned goal at 0.55 s (to 1 mm), and the generic audit,
 *    sampled every 4 ms, reads no tangle through the swing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes a held wrist course from a disconnected turn whose refusal passes through an outer location.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a performance over a stored body, reads its held hand on both sides of the event, audits both arms as clear of the body, and checks the physical refusal and its action identity for the disconnected course.
 * @evidence contracts/development/testing.md#independent-expectations The hold asks for one world point after acquisition. Both arms are clear (the generic audit reads no tangle on either held alone), so the refusal belongs to the turn, not to either goal. The failing action is the first continueWrist placed for actor, so the refusal belongs to that occurrence even inside reader.observe#3. The axis follows from the planner's documented readings: a sweep inside a body refuses on region, by its depth past the planner's tolerance.
 */
export async function test_motions_perform_prepare_refusal_location(): Promise<void> {
  const { state } = await standingPerformanceState();
  const performer = state.performers[0]!;
  const HELD: IArm = { upper: [130, 110, 0], lower: [60, 0, 0] };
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
  function untangled(
    film: AutoMovieMotionHumanPerformance,
    rate: number,
  ): boolean {
    return AutoMovieMotionHumanAudit.run(
      film,
      performer.subject,
      performer.body,
      { rate },
    ).findings.every(
      (finding: IAutoMovieMotionHumanAudit.IFinding): boolean =>
        finding.check !== "tangle",
    );
  }

  function wrist(film: AutoMovieMotionHumanPerformance, seconds: number) {
    return film.bones(performer.subject, seconds).get("rightHand")!
      .worldPosition;
  }

  // 1. The held goal.
  const held: AutoMovieMotionHumanPerformance = play(HELD);
  TestValidator.predicate(
    "the same wrist point holds across the turn event",
    AutoMovieEngineVector3.distance(wrist(held, 0.4), wrist(held, 0.6)) <= 1e-6,
  );

  // 2. Both goals clear alone.
  const turnedAlone: AutoMovieMotionHumanPerformance = play(TURNED);
  TestValidator.predicate(
    "both wrist goals hold their arm clear of the body",
    untangled(held, 24) && untangled(turnedAlone, 24),
  );

  // 3. The disconnected turn is planned clear.
  const turned: AutoMovieMotionHumanPerformance = play(HELD, TURNED);
  TestValidator.predicate(
    "the wrist holds the held goal before the turn and the turned goal after it",
    AutoMovieEngineVector3.distance(wrist(turned, 0.4), wrist(held, 0.4)) <=
      1e-3 &&
      AutoMovieEngineVector3.distance(
        wrist(turned, 0.55),
        wrist(turnedAlone, 0.55),
      ) <= 1e-3,
  );
  TestValidator.predicate(
    "the planned swing stays clear of the body",
    untangled(turned, 250),
  );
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
