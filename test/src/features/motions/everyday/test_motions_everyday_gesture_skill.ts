import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanActions,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanActions,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The sequencing skill changes the free swing of a wave on the same clock.
 *
 * Scenarios:
 *
 * 1. A novice and an elite sequencing axis on the same body, seed, and skill for
 *    every other axis keep the start and end of the wave's stroke.
 * 2. The elite wave has greater wrist travel during that stroke. Neither departure
 *    nor return changes, and planning the elite wave again gives identical
 *    wrist samples in a different order.
 */
export async function test_motions_everyday_gesture_skill(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanActions.IParams> =
    motionActionContext(body, { kind: "wave" });
  function wave(sequencing: number): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanActions.gesture.plan({
      ...context,
      skill: { ...context.skill, axes: { ...context.skill.axes, sequencing } },
    });
  }
  const novice: IAutoMovieMotionHumanActionPlan = wave(0);
  const elite: IAutoMovieMotionHumanActionPlan = wave(1);
  const replay: IAutoMovieMotionHumanActionPlan = wave(1);
  const start: number = instant(elite, "strokeStart");
  const end: number = instant(elite, "strokeEnd");
  TestValidator.predicate(
    "sequencing keeps the stroke clock",
    nclose(start, instant(novice, "strokeStart"), 1e-9) &&
      nclose(end, instant(novice, "strokeEnd"), 1e-9) &&
      nclose(elite.duration, novice.duration, 1e-9),
  );

  function wrist(
    plan: IAutoMovieMotionHumanActionPlan,
    seconds: number,
  ): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: "rightHand" },
      seconds,
      before: plan.posture,
    }).position;
  }
  const a: number = start + (end - start) * (5 / 12);
  const b: number = start + (end - start) * (7 / 12);
  function travel(plan: IAutoMovieMotionHumanActionPlan): number {
    return Math.abs(wrist(plan, a).x - wrist(plan, b).x);
  }
  TestValidator.predicate(
    "the more practiced stroke releases the free wrist sweep",
    travel(elite) > travel(novice) + 0.01,
  );
  TestValidator.predicate(
    "the stroke starts and ends at the same hand place and replays",
    vclose(wrist(novice, start), wrist(elite, start), 1e-6) &&
      vclose(wrist(novice, end), wrist(elite, end), 1e-6) &&
      vclose(wrist(replay, b), wrist(elite, b), 1e-9) &&
      vclose(wrist(replay, a), wrist(elite, a), 1e-9),
  );
}

function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find((event: IAutoMovieMotionEvent) => event.name === name)!
      .share * plan.duration
  );
}
