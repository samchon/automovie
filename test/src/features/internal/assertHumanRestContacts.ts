import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRest,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanStance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditSkin } from "../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditSkin";
import { restGoal } from "../../../../packages/motions/src/everyday/internal/restGoal";
import { HumanColliders } from "../../../../packages/motions/src/posture/internal/HumanColliders";
import { HumanHand } from "../../../../packages/motions/src/posture/internal/HumanHand";
import { motionActionContext } from "./motionActionContext";
import { nclose } from "./nclose";

/** How close a laid hand surface must lie to its place, metres. */
const TOLERANCE: number = 0.015;

/**
 * A held contact as read on the displayed rest posture: each laid hand surface
 * within `TOLERANCE` of its place at `placed` and halfway through the hold. A
 * crossed palm's place is the other upper arm's surface as displayed
 * (`upperArmSurface`), since the law states that place on its own frame, and
 * crossed forearms' colliders stay within the tangle audit's skin
 * (`AutoMovieMotionHumanAuditSkin.BUILT`) of each other at every 30th of a
 * second of the hold; any other place is its goal frame read by the frame
 * owner.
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
      (side) => [side, restGoal(context, side, { left, right })] as const,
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
            ? assertHumanRestContacts.upperArmSurface(
                body,
                bones,
                side === "left" ? "right" : "left",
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
    if (left !== "crossed") continue;
    // The forearms lie one on the other through the hold, touching within
    // the skin the tangle audit allows, never through each other.
    const frames: number = Math.ceil((plan.duration - placed) * 30);
    for (let i: number = 0; i <= frames; ++i) {
      const seconds: number = placed + ((plan.duration - placed) * i) / frames;
      const gap: number = assertHumanRestContacts.apart(
        body,
        motionActionContext.display(body, plan.posture(seconds)).bones,
        "leftLowerArm",
        "rightLowerArm",
      );
      if (gap < -AutoMovieMotionHumanAuditSkin.BUILT) {
        failures.push(
          `crossed forearms lie ${(-gap * 1000).toFixed(1)} mm in each other at ${seconds.toFixed(3)} s`,
        );
        break;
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
   * The point of an upper arm's measured surface nearest a point, on the
   * displayed bones, world metres: the point's nearest place on the axis from
   * the shoulder to the elbow, moved the body's measured upper-arm radius
   * toward the point.
   */
  export function upperArmSurface(
    body: IAutoMovieMotionHumanBody,
    bones: ReturnType<typeof motionActionContext.display>["bones"],
    side: AutoMovieHumanSide,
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
    const on: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      shoulder,
      axis,
      Math.max(
        0,
        Math.min(
          length,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point, shoulder),
            axis,
          ),
        ),
      ),
    );
    return AutoMovieEngineVector3.addScaled(
      on,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(point, on),
      ),
      body.measure.upperArmRadius,
    );
  }

  /**
   * The least signed distance between two bones' colliders on the displayed
   * bones, metres, negative where they overlap.
   */
  export function apart(
    body: IAutoMovieMotionHumanBody,
    bones: ReturnType<typeof motionActionContext.display>["bones"],
    first: string,
    second: string,
  ): number {
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliders.placed(body, bones);
    let least: number = Infinity;
    for (const a of placed)
      if (a.bone === first)
        for (const b of placed)
          if (b.bone === second)
            for (const p of a.shapes)
              for (const q of b.shapes)
                least = Math.min(
                  least,
                  AutoMovieEnginePhysics.physicalShapePairDistance(
                    a.pose,
                    p,
                    b.pose,
                    q,
                  ),
                );
    return least;
  }
}
function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}
