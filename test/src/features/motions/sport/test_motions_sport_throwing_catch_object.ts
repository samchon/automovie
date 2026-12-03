import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanThrowing as Throwing,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditTangle } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditTangle";
import { AutoMovieMotionHumanAuditTangleMargin } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditTangleMargin";
import { prepareMotionHumanAuditDepths } from "../../../../../packages/motions/src/audit/internal/prepareMotionHumanAuditDepths";
import { prepareHumanArmAnglesAngles } from "../../../../../packages/motions/src/compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmTrajectoryGrid } from "../../../../../packages/motions/src/compose/internal/humanArmTrajectoryGrid";
import type { HumanArmTrajectory } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectory";
import { prepareHumanArmTrajectoryContext } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryContext";
import { HumanArmTrajectoryOverlap } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryOverlap";
import { HumanArmTrajectoryPairs } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryPairs";
import { HUMAN_ARM_SURFACE_PROBE } from "../../../../../packages/motions/src/posture/internal/HUMAN_ARM_SURFACE_PROBE";
import { HUMAN_ARM_TRAJECTORY_CHECK } from "../../../../../packages/motions/src/posture/internal/HUMAN_ARM_TRAJECTORY_CHECK";
import { prepareHumanColliderPlacement } from "../../../../../packages/motions/src/posture/internal/HumanColliderPlacement";
import { mirrorHumanArmTrajectory } from "../../../../../packages/motions/src/posture/internal/mirrorHumanArmTrajectory";
import { preparePlaceHumanArm } from "../../../../../packages/motions/src/posture/internal/placeHumanArm";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { ballPossessions } from "../../internal/ballPossessions";
import { stockCourtPassFixture } from "../../internal/fixtures/stockCourtPassFixture";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Catch a staged basketball pass with both palms at its authored flight time.
 *
 * Scenarios:
 *
 * 1. The displayed ball moves to the pass target at the catch cue, 0.4 s
 *    after release. Both hands take custody of that physical launch there.
 * 2. The receiver brings the ball to rest in its grip. The take passes the
 *    displayed contact, continuity and range-of-motion checks.
 */
export async function test_motions_sport_throwing_catch_object(): Promise<void> {
  const { body, ball, cast, chestPass } = await stockCourtPassFixture();
  const target: IAutoMovieVector3 = { x: 0, y: 1.33, z: 1.14 };
  const intercept: number = 0.4;
  const passer = chestPass(0.25, target, 0.1);
  const receiver = AutoMovieMotionHumanChain.subject("receiver").play({
    name: "catchObject",
    template: Throwing.catchObject,
    params: { partner: "pass", ball: ball.subject, intercept },
    catching: { prop: ball.subject, hands: ["left", "right"] },
  });
  const take = new AutoMovieMotionHumanPerformance({
    seed: "court-witness",
    performers: [cast("passer", 0, 0, 0), cast("receiver", 0, 1.57, 180)],
    props: [ball],
    composition: passer.with(receiver).node,
  });

  const flight = take.flights(ball.subject)[0]!;
  const receipt = take.segments("receiver")[0]!;
  const contact = receipt.motion.events.find(({ name }) => name === "contact")!;
  const held = receipt.motion.events.find(({ name }) => name === "held")!;
  const at: number = flight.launch + intercept;
  TestValidator.equals("contact is decisive", receipt.motion.decisive, "contact");
  TestValidator.predicate(
    "the physical launch is captured at the authored second",
    flight.published.sphere !== undefined &&
      flight.source.id === "pass" &&
      flight.capturedAt !== undefined &&
      nclose(flight.capturedAt, at, 1e-9) &&
      nclose(receipt.offset + contact.time, at, 1e-9),
  );
  const shown = take.prop(ball.subject);
  const sphere = ball.shapes?.[0];
  if (sphere?.kind !== "sphere") throw new Error("The stock ball needs a sphere");
  const centreAt = (time: number): IAutoMovieVector3 => {
    const frame = shown(time);
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        sphere.transform.position,
      ),
    );
  };
  const incoming: IAutoMovieVector3 = centreAt(at - 1 / 48);
  const received: IAutoMovieVector3 = centreAt(at);
  TestValidator.predicate(
    "the displayed sphere centre arrives from the front",
    incoming.z < target.z && vclose(received, target, 0.005),
  );

  const play = take.play(ball.subject);
  TestValidator.equals(
    "the same ball passes between performers",
    ballPossessions(play),
    ["hold:passer:false", "launch:passer", "hold:receiver:true"],
  );
  const caught = play.events.find(
    (event) => event.kind === "hold" && event.caught,
  );
  TestValidator.predicate(
    "custody lasts from contact through held",
    caught?.kind === "hold" &&
      nclose(caught.start, at, 1e-9) &&
      caught.end >= receipt.offset + held.time,
  );
  TestValidator.equals(
    "the two receiving palms share custody",
    receipt.motion.holds
      .filter(
        ({ caught }): boolean => caught?.launch === flight.published,
      )
      .map(({ side }) => side),
    ["left", "right"],
  );
  try {
    assertTakeClean("the planted two-palm catch", take);
  } catch (error: unknown) {
    const sample: number = 1.75;
    const tangles = AutoMovieMotionHumanAuditTangle.preparePose(body);
    const track = receipt.motion.tracks.find((entry) => entry.type === "posture");
    const fitted = track?.read(sample - receipt.offset);
    const raw =
      fitted === undefined
        ? undefined
        : AutoMovieMotionHumanPose.prepareResolve(receipt.context)(fitted);
    const projected =
      fitted === undefined
        ? undefined
        : AutoMovieMotionHumanPosture.prepareDisplay(body)(fitted);
    const pair = ({ a, b }: IAutoMovieMotionHumanAuditTangle.IPair): boolean =>
      (a === "leftLowerArm" && b === "spine") ||
      (a === "spine" && b === "leftLowerArm");
    const phases = receipt.motion.events.map(({ name, time }) => ({
      name,
      time: time + receipt.offset,
    }));
    const clock = receipt.motion.events;
    const end = receipt.motion.end;
    const grid = humanArmTrajectoryGrid({
      start: clock[0]!.time,
      ready: contact.time,
      relax: end,
      end,
      knots: clock.slice(1).map(({ time }) => time),
    });
    function plannerDepth(
      pose: IAutoMoviePose,
      mirrored: boolean,
    ): { forward: number; reverse: number } {
      const problem: HumanArmTrajectory.IProblem = {
        body,
        times: [sample],
        bases: [{ pose, others: [] }],
        arms: (["left", "right"] as const).map((side) => ({
          side,
          rest: prepareHumanArmAnglesAngles(side)(pose),
          sites: [undefined],
        })),
        ratio: (): number => 1,
      };
      const canonical = mirrored ? mirrorHumanArmTrajectory(problem) : problem;
      const model = prepareHumanArmTrajectoryContext(
        body,
        canonical.arms.map(({ side }) => side),
      )(canonical);
      const frame = model.frames[0]![0]!;
      const placed = preparePlaceHumanArm(model.setups[0]!)(frame)(model.rest[0]!);
      const readings = HumanArmTrajectoryPairs.prepareDeepest(
        model,
        0,
        HUMAN_ARM_TRAJECTORY_CHECK,
      )(0)(placed);
      const depths = readings.flatMap(({ probe, shape, short }) =>
        frame.shapes[shape]?.bone === "spine" &&
        frame.surface[probe - HUMAN_ARM_SURFACE_PROBE]?.owner === "lower"
          ? [short]
          : [],
      );
      const reverse = HumanArmTrajectoryOverlap.prepareEmbedded(
        model,
        0,
        HUMAN_ARM_TRAJECTORY_CHECK,
      )(0)(placed);
      return {
        forward: Math.max(0, ...depths),
        reverse: Math.max(
          0,
          ...reverse.flatMap(({ bone, owner, short }) =>
            bone === "spine" && owner === "lower" ? [short] : [],
          ),
        ),
      };
    }
    const bones = take.bones("receiver")(sample);
    const shapes = prepareHumanColliderPlacement(body)(bones);
    const model = body.tangle;
    const arm = model.parts.findIndex(({ bone }) => bone === "leftLowerArm");
    const spine = model.parts.findIndex(({ bone }) => bone === "spine");
    const depth = (from: number, into: number): number =>
      AutoMovieMotionHumanAuditTangleMargin.prepareOwn(model, from, into)(
        shapes[from]!,
        prepareMotionHumanAuditDepths(model.parts[into]!.shapes)(shapes[into]!),
      ).excess;
    console.error(
      "Planted catch clearance diagnostic",
      JSON.stringify({
        sample,
        entryTime: receipt.entryTime,
        launch: flight.launch,
        capturedAt: flight.capturedAt,
        phases,
        fitted: raw === undefined
          ? null
          : tangles(body.poseResolution.resolveMap(raw)).find(pair) ?? null,
        projected: projected === undefined
          ? null
          : tangles(body.poseResolution.resolveMap(projected)).find(pair) ?? null,
        displayed: tangles(bones).find(pair) ?? null,
        displayedChannelsMetres: {
          forward: depth(arm, spine),
          reverse: depth(spine, arm),
          solid: AutoMovieMotionHumanAuditTangleMargin.prepareExact(
            model,
            Math.min(arm, spine),
            Math.max(arm, spine),
          )(shapes[Math.min(arm, spine)]!, shapes[Math.max(arm, spine)]!).excess,
        },
        plannerExcessMillimetres: raw === undefined
          ? null
          : [plannerDepth(raw, false), plannerDepth(raw, true)],
        neighbouringKnots: grid
          .map((time) => time + receipt.offset)
          .filter((time) => Math.abs(time - sample) < 0.07)
          .map((time) => ({
            time,
            displayed: tangles(take.bones("receiver")(time)).find(pair)?.depth ?? 0,
          })),
      }),
    );
    throw error;
  }
}
