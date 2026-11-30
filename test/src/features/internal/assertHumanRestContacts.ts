import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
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
import { motionActionContext } from "./motionActionContext";
import { nclose } from "./nclose";

/** How close a laid hand surface must lie to its place, metres. */
const TOLERANCE: number = 0.015;

/**
 * A held contact as read on the displayed rest posture: each laid hand surface
 * within `TOLERANCE` of its place at `placed` and halfway through the hold. A
 * crossed palm's place is the front of the other upper arm as displayed
 * (`upperArmFront`), since the law states that place on its own frame; any
 * other place is its goal frame read by the frame owner.
 */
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
    const goals = (["left", "right"] as const).map(
      (side) => [side, restGoal(body, side, { left, right })] as const,
    );
    for (const seconds of [placed + 0.5, placed]) {
      const posture = plan.posture(seconds);
      const { bones } = motionActionContext.display(body, posture);
      const before: (at: number) => typeof posture = (at) =>
        at === seconds ? posture : plan.posture(at);
      for (const [side, goal] of goals) {
        if (goal === undefined) continue;
        const laid: IAutoMovieVector3 = assertHumanRestContacts.surface(
          body,
          bones,
          goal,
        );
        // A crossed palm lies on the other arm, read on that arm as
        // displayed rather than on the law's own goal frame.
        const place: IAutoMovieVector3 =
          (side === "left" ? left : right) === "crossed"
            ? assertHumanRestContacts.upperArmFront(
                body,
                bones,
                side === "left" ? "right" : "left",
                AutoMovieEngineQuaternion.rotateVector(
                  AutoMovieMotionHumanFrame.at(context, {
                    target: { type: "root" },
                    seconds,
                    before,
                  }).rotation,
                  { x: 0, y: 0, z: 1 },
                ),
                laid,
              )
            : AutoMovieMotionHumanFrame.at(context, {
                target: goal.target,
                seconds,
                before,
              }).position;
        const gap: number = AutoMovieEngineVector3.distance(laid, place);
        if (gap >= TOLERANCE)
          failures.push(
            `${left}/${right} ${side} misses its place by ${(gap * 1000).toFixed(1)} mm at ${seconds.toFixed(2)} s`,
          );
      }
    }
  }
  if (failures.length !== 0) throw new Error(failures.join("\n"));
}

/** Measurements shared by the rest contact assertions. */
export namespace assertHumanRestContacts {
  /** A goal's hand surface on the displayed bones, world metres. */
  export function surface(
    body: IAutoMovieMotionHumanBody,
    bones: ReturnType<typeof motionActionContext.display>["bones"],
    goal: IAutoMovieMotionHumanEffectorGoal,
  ): IAutoMovieVector3 {
    const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
      goal.effector;
    if (effector.type !== "hand") throw new Error("A rest lays a hand");
    return HumanHand.frame(
      body,
      bones,
      effector.side,
      effector.surface ?? "palm",
    ).point;
  }

  /**
   * The front of an upper arm level with a point, on the displayed bones, world
   * metres: the point's nearest place on the axis from the shoulder to the
   * elbow, moved the body's measured upper-arm radius along the heading made
   * square to that axis.
   */
  export function upperArmFront(
    body: IAutoMovieMotionHumanBody,
    bones: ReturnType<typeof motionActionContext.display>["bones"],
    side: AutoMovieHumanSide,
    ahead: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const shoulder: IAutoMovieVector3 = bones.get(
      `${side}UpperArm`,
    )!.worldPosition;
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones.get(`${side}LowerArm`)!.worldPosition,
      shoulder,
    );
    const length: number = AutoMovieEngineVector3.length(span);
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      span,
      1 / length,
    );
    const along: number = Math.max(
      0,
      Math.min(
        length,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(point, shoulder),
          axis,
        ),
      ),
    );
    const front: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        ahead,
        AutoMovieEngineVector3.scale(
          axis,
          AutoMovieEngineVector3.dot(ahead, axis),
        ),
      ),
    );
    return AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(shoulder, axis, along),
      front,
      body.measure.upperArmRadius,
    );
  }
}

function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}
