import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { conductFigure } from "../../../../../packages/motions/src/music/internal/conductFigure";
import { conductTip } from "../../../../../packages/motions/src/music/internal/conductTip";
import { AutoMovieMotionHumanInstrument } from "../../../../../packages/motions/src/next/AutoMovieMotionHumanInstrument";
import { humanFixture } from "../../internal/fixtures/humanFixture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { testAffordance } from "../../internal/fixtures/testAffordance";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

/**
 * Check the conducting figure and timed baton-tip path.
 *
 * Scenarios:
 *
 * 1. On the posed body, place the right-hand 2/4 figure and check its top and
 *    second ictus. Mirror the second ictus for the left hand.
 * 2. With one second of lead and uneven beat spacing, sample the initial top,
 *    first ictus, midpoint rebounds and final held ictus out of order. The
 *    sampler reads the beat clock once per beat during preparation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases identify measured body geometry, figure points, tempo and sample times.
 * @evidence contracts/development/testing.md#behavioral-verification The conducting figure and tip path consume separate typed body and beat fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Measured limb lengths and the prescribed figure coefficients give the expected points. The individually spaced beat intervals and the full rebound supply their midpoints.
 */
export async function test_motions_music_conduct(): Promise<void> {
  // 1. The figure.
  const m: IAutoMovieBodyMeasure = (await humanFixture("m-average")).measure;
  const posture: Parameters<typeof conductFigure>[0] = {
    root: { x: 1, y: 0.9, z: 2 },
    yaw: 0,
  };
  const h: number = conductFigure.HALF;
  const y: number = m.shoulderHeight - 0.1;
  const z: number = 2 + m.forearm + 0.6 * m.upperArm;
  const right: ReturnType<typeof conductFigure> = conductFigure(
    posture,
    m,
    "right",
    "2/4",
    2,
  );
  const left: ReturnType<typeof conductFigure> = conductFigure(
    posture,
    m,
    "left",
    "2/4",
    2,
  );
  const cx: number = 1 - 0.5 * m.shoulderHalfWidth;
  const lx: number = 1 + 0.5 * m.shoulderHalfWidth;
  TestValidator.predicate(
    "the figure and its mirror",
    vclose(right.ictus[1]!, { x: cx - 0.2 * h, y: y - 0.4 * h, z }, 1e-12) &&
      vclose(right.top, { x: cx, y: y + h, z }, 1e-12) &&
      vclose(left.ictus[1]!, { x: lx + 0.2 * h, y: y - 0.4 * h, z }, 1e-12),
  );

  // 2. The tip.
  const ictus: IAutoMovieVector3[] = [
    { x: 0, y: 1, z: 0 },
    { x: 0.2, y: 0.8, z: 0 },
    { x: -0.2, y: 0.9, z: 0 },
  ];
  const top: IAutoMovieVector3 = { x: 0, y: 1.2, z: 0 };
  const times: readonly number[] = [1, 1.4, 2];
  let beatReads: number = 0;
  const beats: Pick<
    IAutoMovieMotionHumanDanceBeats,
    "count" | "period" | "at"
  > = {
    count: times.length,
    period: 0.5,
    at: (k: number): number => {
      ++beatReads;
      return times[k - 1]!;
    },
  };
  const tip: (seconds: number) => IAutoMovieVector3 = conductTip(
    ictus,
    top,
    beats,
    0.1,
  );
  TestValidator.predicate(
    "the preparation, the beats and the hold",
    vclose(tip(3), ictus[2]!, 1e-12) &&
      vclose(tip(1.7), { x: 0, y: 0.95, z: 0 }, 1e-12) &&
      vclose(tip(0), top, 1e-12) &&
      vclose(tip(1), ictus[0]!, 1e-12) &&
      vclose(tip(1.2), { x: 0.1, y: 1, z: 0 }, 1e-12),
  );
  TestValidator.equals(
    "one clock read per prepared beat",
    beatReads,
    beats.count,
  );
  await exactCues();
}

/* A poised conductor follows six actual cue instants over the full arm course. */
async function exactCues(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const neutral = motionActionContext(body, {}).entry.posture;
  const bones = motionActionContext.display(body, neutral).bones;
  const rest: IAutoMovieResolvedBone = bones.get("rightHand")!;
  const grip: IAutoMovieVector3 = body.surfaces.sockets.gripRight.point;
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 0.24 };
  const m: IAutoMovieBodyMeasure = body.measure;
  const place = (x: number, y: number): IAutoMovieVector3 => ({
    x: neutral.root.x - 0.5 * m.shoulderHalfWidth + 0.18 * x,
    y: m.shoulderHeight - 0.1 + 0.18 * y,
    z: neutral.root.z + m.forearm + 0.6 * m.upperArm,
  });
  const top: IAutoMovieVector3 = place(0, 1);
  const lever: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineQuaternion.rotateVector(rest.worldRotation, grip),
    forward,
  );
  // Begin at the figure's top so the arm reaches the first cue with a clear
  // path inside the authored tempo.
  const posture: IAutoMovieMotionHumanPosture = {
    ...neutral,
    limbs: {
      ...neutral.limbs,
      rightArm: {
        point: AutoMovieEngineVector3.subtract(top, lever),
        bend: AutoMovieEngineVector3.add(
          bones.get("rightUpperArm")!.worldPosition,
          { x: -0.18, y: -0.16, z: 0.06 },
        ),
        rotation: rest.worldRotation,
      },
    },
  };
  const hand: IAutoMovieResolvedBone = motionActionContext
    .display(body, posture)
    .bones.get("rightHand")!;
  const baton: IAutoMovieMotionHumanProp = {
    subject: "baton",
    frame: {
      position: AutoMovieEngineVector3.add(
        hand.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, grip),
      ),
      rotation: hand.worldRotation,
    },
    points: {},
    affordances: [
      testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }),
      testAffordance(
        "tip",
        "socket",
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(hand.worldRotation),
          forward,
        ),
      ),
    ],
  };
  const start: number = 10;
  const cues = [0.45, 0.88, 1.58, 1.91, 2.6, 3.13].map((seconds) => ({
    name: "beat",
    seconds: start + seconds,
  }));
  const times: number[] = cues.map((cue) => cue.seconds - start);
  const params: IAutoMovieMotionHumanConduct.IParams = {
    baton: baton.subject,
    meter: "3/4",
    lock: { of: "click", mode: "exact" },
  };
  const plan = AutoMovieMotionHumanInstrument.conduct.plan({
    ...motionActionContext(body, params, {
      posture,
      props: [baton],
      holds: { right: baton.subject },
      start,
    }),
    cue: () => cues,
  });
  plan.prepare?.();
  const first: number = times[0]!;
  const last: number = times.at(-1)!;
  const at = (name: string): number =>
    plan.events.find((event) => event.name === name)!.share * plan.duration;
  TestValidator.equals(
    "the exact score's opening and closing cues",
    [at("strokeStart"), at("strokeEnd")],
    [first, last],
  );

  const figure = [place(0, -1), place(-1, -0.6), place(-0.3, -0.2)];
  function expected(seconds: number): IAutoMovieVector3 {
    const i: number = times.findIndex((time) => seconds <= time);
    if (i < 0) return figure[2]!;
    const from: IAutoMovieVector3 = i === 0 ? top : figure[(i - 1) % 3]!;
    const to: IAutoMovieVector3 = figure[i % 3]!;
    const opening: number = times[i - 1] ?? 0;
    const u: number = (seconds - opening) / (times[i]! - opening);
    return {
      x: from.x + (to.x - from.x) * u,
      y: from.y + (to.y - from.y) * u + 0.108 * Math.sin(Math.PI * u),
      z: from.z,
    };
  }
  function point(
    wrist: IAutoMovieVector3,
    rotation: IAutoMovieResolvedBone["worldRotation"],
    contact: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      wrist,
      AutoMovieEngineQuaternion.rotateVector(rotation, contact),
    );
  }
  const samples: number[] = [
    plan.duration,
    0.94,
    1.55,
    1.99,
    2.597,
    0.9,
    ...times.flatMap((time, i) => [time, (time + (times[i - 1] ?? 0)) / 2]),
    0,
  ];
  for (const seconds of samples) {
    const goal = plan.goals!.posture(seconds).limbs.rightArm!;
    const target: IAutoMovieVector3 = expected(seconds);
    TestValidator.predicate(
      `the authored tip follows its exact cue interval at ${seconds}`,
      vclose(point(goal.point, goal.rotation!, goal.contact!), target, 1e-12),
    );
    const shown: IAutoMovieResolvedBone = motionActionContext
      .display(body, plan.posture(seconds))
      .bones.get("rightHand")!;
    const stable: IAutoMovieVector3 =
      seconds === 0
        ? point(hand.worldPosition, hand.worldRotation, goal.contact!)
        : target;
    TestValidator.predicate(
      `the displayed tip reaches the prepared target at ${seconds}`,
      vclose(
        point(shown.worldPosition, shown.worldRotation, goal.contact!),
        stable,
        0.005,
      ),
    );
  }
}
