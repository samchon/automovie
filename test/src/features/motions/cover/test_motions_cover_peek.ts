import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCover,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { planCover } from "../../../../../packages/motions/src/cover/internal/planCover";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A quick peek tilts the body above the hips over the planted feet until the
 * head crosses the wall end's plane by the exposure, holds one look and tilts
 * back, the head exposed for well under a second.
 *
 * An m-average performer stands at the origin facing +Z with its back to a
 * wall whose face lies in the plane z = -0.3, its normal +Z and its right end
 * at x = 0.18, so the performer's left (+X) is the way out.
 *
 * Scenarios:
 *
 * 1. Midway through the hold the head joint lies 0.12 m past the end's plane
 *    (the default exposure), within 1 cm.
 * 2. Both toes stay where the entry plants them, within 1 cm, at the hold.
 * 3. At the end the head is back where it started, within 1 mm.
 * 4. `peekOut` precedes `peekBack`, and the head lies past the end's plane
 *    for under a second (the quick peek's bound), read on a 10 ms grid.
 * 5. A wall end behind the head's own position is refused on `side`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the exposure, the planted feet, the return, the timing bound and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the peek through the cover planner on a typed wall prop and reads its postures by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The exposure is the stated 0.12 m measured along +X from the end's x; the exposure bound is the quick peek's "well under a second" (Police1).
 */
export async function test_motions_cover_peek(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const END: number = 0.18;
  function context(
    end: number,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCover.IParams> {
    const wall: IAutoMovieMotionHumanProp = {
      subject: "wall",
      frame: {
        position: { x: end - 1, y: 0, z: -0.3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      fixed: true,
      affordances: [
        {
          id: "face",
          kind: "surface",
          extent: null,
          width: 2,
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
    };
    return motionActionContext<IAutoMovieMotionHumanCover.IParams>(
      body,
      { kind: "peek", wall: "wall", face: "face", side: "right" },
      { props: [wall] },
    );
  }
  function bone(
    plan: IAutoMovieMotionHumanActionPlan,
    seconds: number,
    name: "head" | "leftToes" | "rightToes",
  ): IAutoMovieVector3 {
    const posture = plan.posture(seconds);
    return poseBones(body, resolveHumanPosture(body, posture)).get(name)!
      .worldPosition;
  }

  const plan: IAutoMovieMotionHumanActionPlan = planCover(context(END));
  const at = (name: string): number =>
    plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)!
      .share * plan.duration;
  const out: number = at("peekOut");
  const back: number = at("peekBack");
  const mid: number = (out + back) / 2;

  TestValidator.predicate(
    "the head crosses the end's plane by the exposure at the hold",
    nclose(bone(plan, mid, "head").x - END, 0.12, 0.01),
  );
  TestValidator.predicate(
    "both toes stay on their plants",
    vclose(bone(plan, mid, "leftToes"), bone(plan, 0, "leftToes"), 0.01) &&
      vclose(bone(plan, mid, "rightToes"), bone(plan, 0, "rightToes"), 0.01),
  );
  TestValidator.predicate(
    "the head returns to where it started",
    AutoMovieEngineVector3.distance(
      bone(plan, plan.duration, "head"),
      bone(plan, 0, "head"),
    ) < 0.001,
  );
  // The head is exposed while it lies past the end's plane, read on a
  // 10 ms grid over the whole peek.
  const grid: number[] = Array.from(
    { length: Math.ceil(plan.duration / 0.01) + 1 },
    (_: unknown, i: number): number => Math.min(plan.duration, i * 0.01),
  );
  const exposed: number[] = grid.filter(
    (seconds: number): boolean => bone(plan, seconds, "head").x > END,
  );
  TestValidator.predicate(
    "peekOut precedes peekBack and the head is exposed for under a second",
    out < back &&
      exposed.length > 0 &&
      exposed[exposed.length - 1]! - exposed[0]! < 1,
  );

  let refused: boolean = false;
  try {
    planCover(context(-0.05));
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refused = error.kind === "affordance" && error.axis === "side";
  }
  TestValidator.predicate("an end behind the head is refused", refused);
}
