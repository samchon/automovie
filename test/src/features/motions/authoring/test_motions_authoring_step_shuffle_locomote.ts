import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A lateral shuffle closes each pair without crossing its stance.
 *
 * Scenarios:
 *
 * 1. The nearer foot leads at a supplied metre-per-second speed. The last
 *    pair preserves the original separation and the public event matches it.
 * 2. A diagonal route is refused on the path axis.
 */
export async function test_motions_authoring_step_shuffle_locomote(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const { left, right } = context.entry.feet;
  const target: IAutoMovieVector3 = {
    x: (left.ankle.x + right.ankle.x) / 2 + 0.43,
    y: 0,
    z: (left.ankle.z + right.ankle.z) / 2,
  };
  const route: IAutoMovieMotionHumanStep.IMeasureLocomote = {
    mode: "shuffle",
    path: [target],
    speed: 0.5,
  };
  const result = AutoMovieMotionHumanStep.measureLocomote(context, route);
  if (!result.success) throw new Error(result.reason);
  const near = left.ankle.x > right.ankle.x ? "left" : "right";
  const far = near === "left" ? "right" : "left";
  TestValidator.equals(
    "the nearer foot makes every opening landing",
    result.footfalls.every(
      ({ side }, index) => side === (index % 2 === 0 ? near : far),
    ),
    true,
  );
  const first = result.footfalls.at(-2)!;
  const last = result.footfalls.at(-1)!;
  TestValidator.equals(
    "the pair preserves its lateral spacing at arrival",
    nclose((first.point.x + last.point.x) / 2, target.x, 1e-9) && nclose(Math.abs(first.point.x - last.point.x), Math.abs(left.ankle.x - right.ankle.x), 1e-9),
    true,
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "slide", length: 1, fixed: true },
      { name: "settle", length: 0.2, fixed: true },
    ],
  });
  const part = AutoMovieMotionHumanStep.locomote(context, {
    ...route,
    phases,
    start: "slide",
    end: "settle",
  });
  TestValidator.equals(
    "the travel clock matches distance divided by speed",
    nclose(part.events.find(({ name }) => name === "arrive")!.time, 0.86, 1e-9),
    true,
  );
  const diagonal = AutoMovieMotionHumanStep.measureLocomote(context, {
    ...route,
    path: [{ ...target, z: target.z + 0.1 }],
  });
  TestValidator.equals(
    "a diagonal route identifies the path",
    diagonal.success ? null : diagonal.axis,
    "path",
  );
}
