import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanThrowing,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Synchronize the planned arm delivery, ball custody and release cue.
 *
 * Scenarios:
 *
 * 1. A held tennis ball leaves at 0.4 s in a one-second delivery. Its grip
 *    ends at launch, both feet stay planted, and the standing cut opens.
 * 2. An implied delivery keeps the same cue and arm track with a free hand.
 * 3. A nonstanding base, an overlay, missing or shared custody and an
 *    occupied implied hand are refused. So are zero speed and follow-through.
 * 4. The seed replays the launch and the posture reads independently of order.
 */
export async function test_motions_sport_throwing_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const options: motionActionContext.IOptions = {
    offset: 4,
    seed: "sports-throw",
    posture: {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    },
  };
  const entry = motionActionContext(body, {}, options).entry;
  const bones: IAutoMovieResolvedBones = body.poseResolution
    .prepareBones(["rightUpperArm", "rightHand"])
    .map(entry.pose);
  const shoulder = bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const hand = bones[AutoMovieEngineBoneIndex.rightHand]!;
  const implied: AutoMovieMotionHumanThrowing.IThrow = {
    side: "right",
    release: {
      position: {
        x: shoulder.x - 0.12,
        y: shoulder.y - 0.16,
        z: shoulder.z + 0.34,
      },
      rotation: hand.worldRotation,
    },
    velocity: { x: 0, y: 0.75, z: 3 },
    deliver: 0.4,
    recover: 0.6,
    follow: 0.08,
  };
  const ball = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "tennis",
  });
  const held: motionActionContext.IOptions = {
    ...options,
    holds: { right: "ball" },
    carried: {
      right: {
        position: { x: 0, y: 0, z: 0.04 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    props: [
      {
        subject: "ball",
        frame: implied.release,
        points: {},
        shapes: ball.shapes(),
        body: ball.body,
      },
    ],
  };
  const actual: AutoMovieMotionHumanThrowing.IThrow = {
    ...implied,
    ball: "ball",
  };
  const { throwObject } = AutoMovieMotionHumanThrowing;
  const plan: IAutoMovieMotionHumanPrepared = throwObject(
    motionActionContext(body, actual, held),
  );
  const rehearsal: IAutoMovieMotionHumanPrepared = throwObject(
    motionActionContext(body, implied, options),
  );
  for (const delivery of [plan, rehearsal]) {
    TestValidator.predicate("one-second action", nclose(delivery.end, 1, 1e-9));
    TestValidator.equals("release is decisive", delivery.decisive, "release");
    TestValidator.equals(
      "delivery cues",
      delivery.events.map(({ name }) => name),
      ["release", "contact"],
    );
    TestValidator.predicate(
      "cues coinciding at the fixed release second",
      delivery.events.every(({ time }) => nclose(time, 0.4, 1e-9)),
    );
    TestValidator.equals(
      "right throwing arm",
      delivery.tracks.flatMap((track) =>
        track.type === "limb" ? [track.limb] : [],
      ),
      ["rightArm"],
    );
    const plants = delivery.contacts.filter(({ kind }) => kind === "plant");
    TestValidator.equals(
      "both feet planted",
      plants.map(({ part }) => part),
      ["leftFoot", "rightFoot"],
    );
    TestValidator.predicate(
      "feet stay planted through the return",
      plants.every(
        ({ start, end }) => nclose(start, 0, 1e-9) && nclose(end, 1, 1e-9),
      ),
    );
    TestValidator.equals(
      "cut opens on release",
      delivery.interrupts.stand?.[0]?.window,
      { start: "release", end: 1 },
    );
  }
  TestValidator.equals(
    "one ball launch",
    plan.launches.map(({ prop }) => prop),
    ["ball"],
  );
  const launch: IAutoMovieMotionPropLaunch = plan.launches[0]!;
  TestValidator.predicate(
    "action-local launch",
    nclose(launch.time, 0.4, 1e-9),
  );
  TestValidator.predicate(
    "uses the authored world velocity",
    vclose(launch.velocity, actual.velocity),
  );
  TestValidator.predicate(
    "spherical flight",
    launch.sphere !== undefined &&
      nclose(launch.sphere.radius, ball.dimensions.diameter! / 2),
  );
  const grips = plan.contacts.filter(({ kind }) => kind === "grip");
  TestValidator.equals(
    "only the delivering hand holds the ball",
    grips.map(({ part }) => part),
    ["rightHand"],
  );
  TestValidator.predicate(
    "the entry grip ends at release",
    nclose(grips[0]!.start, 0, 1e-9) && nclose(grips[0]!.end, 0.4, 1e-9),
  );
  TestValidator.equals("ball stays released", plan.holds.length, 0);
  TestValidator.equals(
    "no implied launch or grip",
    [
      rehearsal.launches.length,
      rehearsal.contacts.filter(({ kind }) => kind === "grip").length,
    ],
    [0, 0],
  );

  const cases = [
    { params: actual, fixture: options, kind: "affordance", axis: "ball" },
    {
      params: actual,
      fixture: { ...held, base: { kind: "airborne" } },
      kind: "base",
      axis: "base",
    },
    {
      params: actual,
      fixture: { ...held, holds: { left: "ball", right: "ball" } },
      kind: "affordance",
      axis: "ball",
    },
    { params: implied, fixture: held, kind: "affordance", axis: "side" },
    {
      params: { ...actual, velocity: { x: 0, y: 0, z: 0 } },
      fixture: held,
      kind: "parameter",
      axis: "drive.speed",
    },
    {
      params: { ...actual, follow: 0 },
      fixture: held,
      kind: "parameter",
      axis: "follow",
    },
  ] as const;
  for (const { params, fixture, kind, axis } of cases) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => throwObject(motionActionContext(body, params, fixture)),
    );
    TestValidator.equals(axis, [refusal?.kind, refusal?.axis], [kind, axis]);
  }
  const overlay: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      throwObject({
        ...motionActionContext(body, implied, options),
        carrier: {
          name: "walk",
          posture: () => entry.posture,
          frame: () => {
            throw new Error(
              "A planted delivery must refuse before sampling its carrier.",
            );
          },
        },
      }),
  );
  TestValidator.equals(
    "carrier",
    [overlay?.kind, overlay?.axis],
    ["base", "over"],
  );

  const replay = throwObject(motionActionContext(body, actual, held));
  TestValidator.predicate(
    "seeded release repeats",
    vclose(replay.launches[0]!.point, launch.point),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const first = read(0.4, [], ["rightArm"]).joints.rightUpperArm!;
  read(0.85, [], ["rightArm"]);
  read(0.15, [], ["rightArm"]);
  const last = read(0.4, [], ["rightArm"]).joints.rightUpperArm!;
  TestValidator.predicate(
    "release pose is order independent",
    first.every((angle, i) => nclose(angle, last[i]!, 1e-9)),
  );
}
