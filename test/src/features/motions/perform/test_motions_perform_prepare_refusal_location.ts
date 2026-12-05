import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanPlan } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import {
  prepareAssembleHumanPosture,
} from "../../../../../packages/motions/src/internal/body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { nclose } from "../../internal/nclose";

/**
 * A refusal raised while preparing a wrist trajectory locates the action that asks
 * for it, inside another action's location. A disconnected wrist turn between
 * two wrist goals that each hold the arm clear of the body is no such refusal:
 * the planner reads the colliders swept between its waypoints, finds a clear
 * way between the goals and prepares the swing (before it read only the
 * colliders, its axis spheres refused this swing). An exact wrist goal past the
 * arm's reach is one (`IAutoMovieHumanLimbGoal.reach`).
 *
 * Scenarios:
 *
 * 1. Hold a reachable world wrist goal across the turn event, its arm clear of
 *    the body.
 * 2. Ask for a disconnected wrist turn at that event, to a wrist goal whose arm
 *    is clear of the body too, while another action's location wraps the build.
 * 3. The turn leaves the held arm's elbow path, so its change of path is planned
 *    over the stretch about the event (`trajectoryHumanElbowPath.laid`): the take
 *    is prepared without a refusal, the displayed wrist is on the held goal at
 *    0.4 s and on the turned goal at 0.55 s (to 1 mm), and the generic audit,
 *    sampled every 4 ms, reads no tangle through the swing.
 * 4. Ask the turn instead at a wrist goal 0.1 m past the arm's reach, along the
 *    turned arm's line from its shoulder, and exact: preparing the take is
 *    refused as `reach` on `rightArm.point` with its shortfall of 100 mm (to a
 *    millimetre), and the refusal names its own placed action (`actor`,
 *    `continueWrist`, its first instance), not the outer `reader.observe#3`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes a held wrist trajectory from a disconnected turn whose refusal passes through an outer location.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a performance over a stored body, reads its held hand on both sides of the event, audits both arms as clear of the body, and checks the reach shortfall and the refusing action's identity.
 * @evidence contracts/development/testing.md#independent-expectations The hold asks for one world point after acquisition. Both goals are independently clear. The exact failing goal extends the shoulder-to-wrist line 0.1 m past the arm's measured chain length. The scene places actor's first continueWrist inside reader.observe#3.
 */
export async function test_motions_perform_prepare_refusal_location(): Promise<void> {
  const { state } = await standingPerformanceState();
  const performer = state.performers[0]!;
  const HELD: IArm = { upper: [130, 110, 0], lower: [60, 0, 0] };
  // The upper arm abducted off the waist: hanging there with the elbow bent,
  // the forearm lay 38 mm inside the spine's collider, which the colliders'
  // corner probes read as clear and their exact depth does not.
  const TURNED: IArm = { upper: [-10, 20, 0], lower: [90, 0, -80] };
  function play(arm: IArm, turn?: IArm): AutoMovieMotionHumanPerformance {
    const chain = AutoMovieMotionHumanChain.subject(performer.subject).play({
      name: "continueWrist",
      params: {},
      template(
        context: IAutoMovieMotionHumanActionContext,
      ): IAutoMovieMotionHumanPrepared {
        const assemble = prepareAssembleHumanPosture(context.body);
        const readBones = preparePoseBones(context.body, [
          "rightUpperArm",
          "rightLowerArm",
          "rightHand",
        ]);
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
          const pose: IAutoMoviePose = assemble(posed(at)).pose;
          const bones = readBones(pose);
          const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
          const elbow =
            bones[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
          if (at.past === undefined)
            return {
              point: wrist.worldPosition,
              bend: elbow,
              rotation: wrist.worldRotation,
            };
          // The same line from the shoulder, `past` beyond the arm's reach.
          const shoulder =
            bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
          const reach: number =
            AutoMovieEngineVector3.distance(shoulder, elbow) +
            AutoMovieEngineVector3.distance(elbow, wrist.worldPosition);
          return {
            point: AutoMovieEngineVector3.add(
              shoulder,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.normalize(
                  AutoMovieEngineVector3.subtract(
                    wrist.worldPosition,
                    shoulder,
                  ),
                ),
                reach + at.past,
              ),
            ),
            bend: elbow,
            rotation: wrist.worldRotation,
            reach: "exact",
          };
        }
        const base: IAutoMovieMotionHumanPosture = posed(arm);
        const held: IAutoMovieHumanLimbGoal = goal(arm);
        const turned: IAutoMovieHumanLimbGoal | undefined =
          turn === undefined ? undefined : goal(turn);
        const phases = AutoMovieMotionHumanPhases.sequence(context, {
          phases: [{ name: "held", length: 1, fixed: true, event: false }],
        });
        const part = prepareHumanPlan({
          end: 1,
          events: [{ name: "turn", time: 0.5 }],
          contacts: [],
          hands: ["right"],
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
        });
        return AutoMovieMotionHumanAuthoring.prepare(context, {
          phases,
          base: part,
          parts: [],
        });
      },
    });
    return AutoMovieMotionHumanRefusal.located(
      { performer: "reader", act: "observe", instance: 3 },
      () =>
        new AutoMovieMotionHumanPerformance({
          seed: "prepare-refusal-location",
          performers: [performer],
          composition: chain.node,
        }),
    );
  }
  function untangled(
    film: AutoMovieMotionHumanPerformance,
    rate: number,
  ): boolean {
    return AutoMovieMotionHumanVerdicts.read(film, rate).findings.every(
      ({ check }) => check !== "tangle",
    );
  }

  function wrist(
    film: AutoMovieMotionHumanPerformance,
    seconds: number,
  ): IAutoMovieVector3 {
    const bones = film.bones(performer.subject)(seconds);
    return bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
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

  // 4. An exact turned goal past reach: refused, located to its own action.
  let refused: AutoMovieMotionHumanRefusal | undefined;
  try {
    play(HELD, { ...TURNED, past: 0.1 });
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refused = error;
  }
  TestValidator.equals(
    "the exact goal past reach names its own placed action",
    refused === undefined
      ? undefined
      : [
          refused.kind,
          refused.axis,
          refused.performer,
          refused.act,
          refused.instance,
        ],
    ["reach", "rightArm.point", "actor", "continueWrist", 1],
  );
  TestValidator.predicate(
    "its shortfall is the 100 mm past reach",
    typeof refused?.value === "number" && nclose(refused.value, 100, 1),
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

  /**
   * Metres past the arm's reach, along its line from the shoulder, that its
   * wrist goal is asked at, exact; the wrist itself when absent.
   */
  past?: number;
}
