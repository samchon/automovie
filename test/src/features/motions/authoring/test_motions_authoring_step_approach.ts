import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A public approach reaches the requested chest gap and follows the route and
 * clock of a tracked person.
 *
 * Scenarios:
 *
 * 1. A walk to a world point stops with its sternum 0.8 m short.
 * 2. A stationary leader leaves the gait clock unchanged. A moving leader's frozen
 *    target is read at the same initial position.
 * 3. A bending route takes both tracking modes outside the straight line. Waiting
 *    adds `depart` and preserves the first posture, while pacing has its own
 *    clock. Both reach the same final place in either sample order.
 */
export async function test_motions_authoring_step_approach(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const at: IAutoMovieVector3 = { x: 0, y: 0, z: 2.2 };
  const end: IAutoMovieVector3 = { x: 1.8, y: 0, z: 7.5 };
  const gap: number = 0.8;
  const world: IAutoMovieVector3 = { x: 0, y: 1, z: 4 };
  const pointContext = motionActionContext(body, {});
  const fixed: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanStep.approach(pointContext, {
      target: { kind: "point", frame: "world", at: world },
      at: gap,
    });
  const chest: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(pointContext, {
    target: { type: "site", site: "sternum" },
    seconds: fixed.duration,
    before: fixed.posture,
  }).position;
  TestValidator.predicate(
    "the displayed sternum stops at the world-space gap within 2 mm",
    nclose(Math.hypot(chest.x - world.x, chest.z - world.z), gap, 0.002),
  );

  const leader: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanActions.walk.plan(
      motionActionContext(
        body,
        {
          to: end,
          via: [
            { x: 2.8, y: 0, z: 3.5 },
            { x: 2.6, y: 0, z: 5.3 },
          ],
          pace: "slow" as const,
        },
        { at, subject: "leader" },
      ),
    );
  const still: IAutoMovieMotionHumanActionPlan = {
    ...leader,
    posture: () => leader.posture(0),
  };
  const props: IAutoMovieMotionHumanApproach.IParams = {
    target: { kind: "person", subject: "leader", region: "sternum" },
    at: gap,
  };
  function plan(
    tracked: IAutoMovieMotionHumanActionPlan,
    mode?: IAutoMovieMotionHumanApproach.IParams["track"],
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanStep.approach(
      motionActionContext(
        body,
        {},
        {
          partners: [{ subject: "leader", body, plan: tracked }],
        },
      ),
      { ...props, ...(mode === undefined ? {} : { track: mode }) },
    );
  }
  const stationary: IAutoMovieMotionHumanActionPlan = plan(still);
  const watched: IAutoMovieMotionHumanActionPlan = plan(still, "pace");
  const frozen: IAutoMovieMotionHumanActionPlan = plan(leader);
  TestValidator.predicate(
    "tracking a stationary leader and freezing a moving one both keep the original plan",
    [watched, frozen].every(
      (p) =>
        nclose(p.duration, stationary.duration) &&
        vclose(
          p.posture(p.duration).root,
          stationary.posture(stationary.duration).root,
        ),
    ),
  );

  const waited: IAutoMovieMotionHumanActionPlan = plan(leader, true);
  const paced: IAutoMovieMotionHumanActionPlan = plan(leader, "pace");
  const depart: number =
    waited.events.find((event) => event.name === "depart")!.share *
    waited.duration;
  TestValidator.predicate(
    "the paced route starts without a wait and the delayed route holds until its depart cue",
    depart > 0 &&
      !paced.events.some((event) => event.name === "depart") &&
      vclose(waited.posture(depart / 2).root, waited.posture(0).root) &&
      nclose(waited.duration, Math.ceil(leader.duration / 0.5) * 0.5 + 0.42),
  );
  TestValidator.predicate(
    "both tracking clocks arrive at the same stop",
    vclose(
      waited.posture(waited.duration).root,
      paced.posture(paced.duration).root,
    ),
  );
  for (const p of [waited, paced]) {
    const times: number[] = Array.from(
      { length: 21 },
      (_, i) => (i * p.duration) / 20,
    );
    const roots: IAutoMovieVector3[] = times.map(
      (time) => p.posture(time).root,
    );
    const reverse: number[] = [...times].reverse();
    TestValidator.predicate(
      "the route visits the bend and reads the same roots in reverse sample order",
      roots.some((root) => root.x > end.x + 0.1) &&
        reverse.every((time, i) =>
          vclose(p.posture(time).root, roots[roots.length - i - 1]!),
        ),
    );
  }
}
