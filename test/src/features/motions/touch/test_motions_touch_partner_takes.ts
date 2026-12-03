import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A cheek kiss and a shoulder pat between two standing partners, each staged
 * through the public chain.
 *
 * Scenarios, two m-average performers facing each other 0.45 m apart after a
 * 0.4 s stand:
 *
 * 1. `a` kisses `b`'s right cheek: the kiss publishes `ready` (the lips arrive)
 *    before `relax` (they leave), and the take passes the take verdicts.
 * 2. `a` pats `b`'s left shoulder: the touch publishes `ready` before `relax`,
 *    and the take passes the take verdicts.
 */
export async function test_motions_touch_partner_takes(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const approach = AutoMovieMotionHumanChain.subject("a").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 0.4 },
  });

  // 1. The cheek kiss.
  const kissed: AutoMovieMotionHumanPerformance = stage(
    body,
    "kiss",
    approach.play({
      name: "kiss",
      template: AutoMovieMotionHumanTouch.kiss,
      params: { partner: "b", region: "cheekRight" },
    }),
  );
  ordered(entryOf(kissed, "kiss"));
  assertTakeClean("the cheek kiss", kissed);

  // 2. The shoulder pat.
  const patted: AutoMovieMotionHumanPerformance = stage(
    body,
    "touch",
    approach.play({
      name: "touch",
      template: AutoMovieMotionHumanTouch.touch,
      params: {
        target: { kind: "person", subject: "b", region: "shoulderLeft" },
        kind: "pat",
      },
    }),
  );
  ordered(entryOf(patted, "touch"));
  assertTakeClean("the shoulder pat", patted);
}

/* Two m-average partners facing each other, `a` acting and `b` standing. */
function stage(
  body: IAutoMovieMotionHumanBody,
  seed: string,
  acting: AutoMovieMotionHumanChain,
): AutoMovieMotionHumanPerformance {
  return new AutoMovieMotionHumanPerformance({
    seed: `touch-partner-${seed}`,
    performers: [
      {
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
      {
        subject: "b",
        body,
        at: { x: 0, y: 0, z: 0.45 },
        yaw: 180,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [],
    composition: acting.with(
      AutoMovieMotionHumanChain.subject("b").play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 4 },
      }),
    ).node,
  });
}

/* `a`'s scheduled action of a capability. */
function entryOf(
  take: AutoMovieMotionHumanPerformance,
  capability: string,
): IAutoMovieScheduleEntry {
  const entry: IAutoMovieScheduleEntry | undefined = take.schedule.entries.find(
    (e: IAutoMovieScheduleEntry): boolean =>
      e.subject === "a" && e.intent.capability === capability,
  );
  TestValidator.predicate(`a ${capability} is scheduled`, entry !== undefined);
  return entry!;
}

/* `ready` comes before `relax`. */
function ordered(entry: IAutoMovieScheduleEntry): void {
  const at = (name: string): number | undefined =>
    entry.events?.find((e: IAutoMovieScheduleCue): boolean => e.name === name)
      ?.time;
  TestValidator.predicate(
    `${entry.intent.capability} arrives before it leaves`,
    at("ready") !== undefined &&
      at("relax") !== undefined &&
      at("ready")! < at("relax")!,
  );
}
