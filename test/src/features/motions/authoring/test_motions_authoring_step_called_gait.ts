import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGait,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { HumanGait } from "../../../../../packages/motions/src/lexicon/internal/HumanGait";

/**
 * A called march keeps its drill count across independent take seeds.
 *
 * Scenarios:
 *
 * 1. The US Army quick-time march follows the prescribed 120 steps a minute: each
 *    pair of consecutive heel strikes is separated by half a second.
 * 2. Another seed leaves the strike times, total duration and destination
 *    unchanged. The equal-seed replay gives the same result under shuffled root
 *    reads.
 */
export async function test_motions_authoring_step_called_gait(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanGait.IMarch = {
    to: { x: 0, y: 0, z: 3.048 },
  };
  const first: IAutoMovieMotionHumanActionPlan = march("quick-a");
  const second: IAutoMovieMotionHumanActionPlan = march("quick-b");
  const firstStrikes: number[] = strikes(first);
  const secondStrikes: number[] = strikes(second);
  TestValidator.predicate(
    "the drill's half-second intervals",
    firstStrikes.length >= 3 &&
      firstStrikes
        .slice(1)
        .every((second: number, i: number): boolean =>
          nclose(second - firstStrikes[i]!, 0.5, 1e-9),
        ),
  );
  TestValidator.predicate(
    "seed does not move the called strikes or final root",
    firstStrikes.length === secondStrikes.length &&
      firstStrikes.every((second: number, i: number): boolean =>
        nclose(second, secondStrikes[i]!, 1e-9),
      ) &&
      nclose(first.duration, second.duration, 1e-9) &&
      vclose(
        first.posture(first.duration).root,
        second.posture(second.duration).root,
        1e-9,
      ),
  );
  const replay: IAutoMovieMotionHumanActionPlan = march("quick-a");
  TestValidator.predicate(
    "a shuffled read does not shift the gait",
    [0.75, 0.25, 0.5, 0.25].every((share: number): boolean =>
      vclose(
        first.posture(first.duration * share).root,
        replay.posture(replay.duration * share).root,
        1e-9,
      ),
    ),
  );

  function march(seed: string): IAutoMovieMotionHumanActionPlan {
    return HumanGait.march.plan(
      motionActionContext(body, params, { seed }),
    );
  }
}

function strikes(plan: IAutoMovieMotionHumanActionPlan): number[] {
  return plan.events
    .filter((event: IAutoMovieMotionEvent): boolean =>
      /HeelStrike\d+$/.test(event.name),
    )
    .map((event: IAutoMovieMotionEvent): number => event.share * plan.duration)
    .sort((a: number, b: number): number => a - b);
}
