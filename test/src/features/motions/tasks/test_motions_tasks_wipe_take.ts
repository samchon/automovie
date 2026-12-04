import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { wipe } from "../../../../../packages/motions/src/internal/tasks/wipe";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Wiping a counter in circles keeps the approach and withdrawal clear of the
 * body, including the handover from the circular stroke to withdrawal.
 *
 * Scenarios:
 *
 * 1. The right hand wipes three circles at the household capture's counter,
 *    225 mm below the elbow, 0.4 m ahead and 0.15 m to the right. The cues
 *    bracket contact and the approach clears the hip.
 * 2. The left hand wipes the mirrored patch and withdraws without an elbow
 *    jump at `strokeEnd`.
 */
export async function test_motions_tasks_wipe_take(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const top: number =
    body.measure.shoulderHeight - body.measure.upperArm - 0.225;
  const cases: readonly { hand: AutoMovieHumanSide; x: number }[] = [
    { hand: "right", x: -0.15 },
    { hand: "left", x: 0.15 },
  ];
  for (const { hand, x } of cases) {
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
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
            hand,
            on: { kind: "point", at: { x, y: top, z: 0.4 }, frame: "world" },
            count: 3,
          },
        }).node,
      });
    const segment: IAutoMovieMotionHumanSegment = take
      .segments("a")
      .find((s: IAutoMovieMotionHumanSegment): boolean => s.name === "wipe")!;
    const time = (name: string): number | undefined =>
      segment.motion.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === name,
      )?.time;
    const strokeStart: number | undefined = time("strokeStart");
    const strokeEnd: number | undefined = time("strokeEnd");
    TestValidator.equals(
      `${hand} ready at strokeStart`,
      time("ready"),
      strokeStart,
    );
    TestValidator.equals(
      `${hand} relax at strokeEnd`,
      time("relax"),
      strokeEnd,
    );
    TestValidator.predicate(
      `${hand} strokeStart before strokeEnd`,
      strokeStart !== undefined &&
        strokeEnd !== undefined &&
        strokeStart < strokeEnd,
    );
    const release: number = segment.offset + strokeEnd!;
    const elbow: number =
      hand === "left"
        ? AutoMovieEngineBoneIndex.leftLowerArm
        : AutoMovieEngineBoneIndex.rightLowerArm;
    const bones = take.bones("a");
    const at = bones(release)[elbow]!.worldPosition;
    // A microsecond leaves the continuous motion negligible even at the
    // audit's speed limit, while sampling both sides of the handover.
    const step: number = 1e-6;
    const before = bones(release - step)[elbow]!.worldPosition;
    const after = bones(release + step)[elbow]!.worldPosition;
    const displacement: number = Math.max(
      AutoMovieEngineVector3.distance(before, at),
      AutoMovieEngineVector3.distance(at, after),
    );
    TestValidator.predicate(
      `${hand} elbow displacement at strokeEnd is ${(displacement * 1000).toFixed(3)} mm`,
      displacement <= AutoMovieEngineFilmTolerance.JUMP,
    );
    assertTakeClean(`m-average ${hand} wipe`, take);
  }
}
