import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { wipe } from "../../../../../packages/motions/src/tasks/internal/wipe";

/**
 * Wiping a counter in circles passes the take verdicts and keeps its events in
 * order.
 *
 * Scenario, a performer at the origin facing +Z wiping three circles on a world
 * point 225 mm below the elbow, 0.4 m ahead and 0.15 m to the right (the
 * household capture case's counter):
 *
 * 1. `ready` falls on `strokeStart` and `relax` on `strokeEnd`, which follows
 *    `strokeStart`.
 * 2. On an m-average body the take passes the verdicts.
 */
export async function test_motions_tasks_wipe_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const top: number =
    body.measure.shoulderHeight - body.measure.upperArm - 0.225;
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "wipe-take",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "wipe",
        template: wipe,
        params: {
          on: {
            kind: "point",
            at: { x: -0.15, y: top, z: 0.4 },
            frame: "world",
          },
          count: 3,
        },
      }).node,
    },
  );
  const segment: IAutoMovieMotionHumanSegment = take
    .segments("a")
    .find((s: IAutoMovieMotionHumanSegment): boolean => s.name === "wipe")!;
  const time = (name: string): number | undefined =>
    segment.motion.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    )?.time;
  const strokeStart: number | undefined = time("strokeStart");
  const strokeEnd: number | undefined = time("strokeEnd");
  TestValidator.equals("ready at strokeStart", time("ready"), strokeStart);
  TestValidator.equals("relax at strokeEnd", time("relax"), strokeEnd);
  TestValidator.predicate(
    "strokeStart before strokeEnd",
    strokeStart !== undefined &&
      strokeEnd !== undefined &&
      strokeStart < strokeEnd,
  );
  assertTakeClean("m-average wipe", take);
}
