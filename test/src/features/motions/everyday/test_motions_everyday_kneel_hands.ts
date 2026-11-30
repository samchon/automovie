import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKneel,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanSeat,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/** How close a resting palm lies to its place, metres. */
const TOLERANCE: number = 0.02;

/**
 * A kneel's hands rest on the thighs once the body settles. A half kneel uses
 * the raised thigh, and the other arm hangs.
 *
 * On an m-average performer standing at the origin facing +Z, staying down:
 *
 * 1. Kneeling on the right knee, at `settled` the left palm lies within 20 mm of
 *    the left thigh's `aboveKnee` place, read by the frame owner on the same
 *    posture, and the right palm is farther than that from the right thigh's
 *    place: that arm hangs.
 * 2. Kneeling on both knees upright, both palms lie within 20 mm of the front
 *    thigh sites half a hand length below the hips.
 * 3. Sitting on the heels keeps the same proximal sites on a smaller body,
 *    independently of the order in which the hold's seconds are read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the postures, which hands rest and where.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the public kneel law on two stored bodies and reads the displayed palms at the hold's start and after shuffled hold reads.
 * @evidence contracts/development/testing.md#independent-expectations The target is the frame owner's distal above-knee site in a half kneel. For two knees, half the hand length divided by the thigh length gives the proximal front-face material coordinate. The same 20 mm bound applies to both.
 */
export async function test_motions_everyday_kneel_hands(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function gaps(
    body: IAutoMovieMotionHumanBody,
    params: IAutoMovieMotionHumanKneel.IParams,
  ): (offset: number) => Record<AutoMovieHumanSide, number> {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams> =
      motionActionContext(body, params);
    const plan: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanSeat.kneel.plan(context);
    const settled: number = instant(plan, "settled");
    return (offset: number): Record<AutoMovieHumanSide, number> => {
      const seconds: number = settled + offset;
      const posture: ReturnType<typeof plan.posture> = plan.posture(seconds);
      const bones: ReturnType<typeof poseBones> = poseBones(
        body,
        resolveHumanPosture(body, posture),
      );
      function gap(side: AutoMovieHumanSide): number {
        const target: IAutoMovieMotionFrameTarget =
          params.kind === "one"
            ? { type: "place", name: "aboveKnee", side }
            : {
                type: "segment",
                link: `${side}UpperLeg`,
                share: body.measure.hand / (2 * body.measure.thigh),
                face: "front",
              };
        const place: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
          target,
          seconds,
          before: () => posture,
        }).position;
        return distance(
          HumanHand.frame(body, bones, side, "palm").point,
          place,
        );
      }
      return { left: gap("left"), right: gap("right") };
    };
  }
  const one: Record<AutoMovieHumanSide, number> = gaps(body, {
    kind: "one",
    knee: "right",
    rise: false,
  })(0);
  TestValidator.predicate(
    "on one knee the raised leg's palm rests on its thigh and the other hangs",
    one.left < TOLERANCE && one.right > TOLERANCE,
  );
  const both: Record<AutoMovieHumanSide, number> = gaps(body, {
    kind: "both",
    rise: false,
  })(0);
  TestValidator.predicate(
    "on both knees both palms rest on their thighs",
    both.left < TOLERANCE && both.right < TOLERANCE,
  );
  const onHeels: ReturnType<typeof gaps> = gaps(
    await humanFixtureBody("f-small"),
    {
      kind: "sitBack",
      rise: true,
    },
  );
  const offsets: readonly number[] = [0, 0.25, 0.75];
  const ordered: Record<AutoMovieHumanSide, number>[] = offsets.map(onHeels);
  for (const index of [2, 0, 1]) {
    const replay: Record<AutoMovieHumanSide, number> = onHeels(offsets[index]!);
    TestValidator.predicate(
      `on the heels both palms keep their sites at hold offset ${offsets[index]}`,
      (["left", "right"] as const).every(
        (side: AutoMovieHumanSide): boolean =>
          replay[side] < TOLERANCE &&
          Math.abs(replay[side] - ordered[index]![side]) < 1e-9,
      ),
    );
  }
}

/*
 * A plan event's second.
 */
function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}

/*
 * The distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
