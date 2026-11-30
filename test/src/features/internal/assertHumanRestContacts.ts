import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRest,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanStance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { restGoal } from "../../../../packages/motions/src/everyday/internal/restGoal";
import { HumanHand } from "../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { motionActionContext } from "./motionActionContext";
import { nclose } from "./nclose";

/** How close a laid hand surface must lie to its place, metres. */
const TOLERANCE: number = 0.015;

/** A held contact as read on the displayed rest posture. */
export function assertHumanRestContacts(
  body: IAutoMovieMotionHumanBody,
  pairs: ReadonlyArray<
    readonly [IAutoMovieMotionHumanRest.Place, IAutoMovieMotionHumanRest.Place]
  >,
): void {
  const failures: string[] = [];
  for (const [left, right] of pairs) {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams> =
      motionActionContext(body, { left, right, hold: 1 });
    let plan: IAutoMovieMotionHumanActionPlan;
    try {
      plan = AutoMovieMotionHumanStance.rest.plan(context);
    } catch (cause: unknown) {
      failures.push(`Could not plan ${left}/${right} rest: ${String(cause)}`);
      continue;
    }
    const placed: number = instant(plan, "placed");
    TestValidator.predicate(
      `${left}/${right} holds the hold`,
      nclose(plan.duration - placed, 1, 1e-6),
    );
    for (const seconds of [placed, placed + 0.5])
      for (const side of ["left", "right"] as const) {
        const goal: IAutoMovieMotionHumanEffectorGoal | undefined = restGoal(
          body,
          side,
          { left, right },
        );
        if (goal === undefined) continue;
        const place: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
          target: goal.target,
          seconds,
          before: plan.posture,
        }).position;
        const gap: number = AutoMovieEngineVector3.distance(
          assertHumanRestContacts.surface(body, plan, goal, seconds),
          place,
        );
        if (gap >= TOLERANCE)
          failures.push(
            `${left}/${right} ${side} misses its place by ${(gap * 1000).toFixed(1)} mm at ${seconds.toFixed(2)} s`,
          );
      }
  }
  if (failures.length !== 0) throw new Error(failures.join("\n"));
}

/** Measurements shared by the rest contact assertions. */
export namespace assertHumanRestContacts {
  /** A goal's hand surface on the plan's resolved posture, world metres. */
  export function surface(
    body: IAutoMovieMotionHumanBody,
    plan: IAutoMovieMotionHumanActionPlan,
    goal: IAutoMovieMotionHumanEffectorGoal,
    seconds: number,
  ): IAutoMovieVector3 {
    const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
      goal.effector;
    if (effector.type !== "hand") throw new Error("A rest lays a hand");
    const bones: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, plan.posture(seconds)),
    );
    return HumanHand.frame(
      body,
      bones,
      effector.side,
      effector.surface ?? "palm",
    ).point;
  }
}

function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}
