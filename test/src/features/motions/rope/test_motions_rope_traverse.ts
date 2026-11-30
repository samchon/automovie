import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanRope,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { ropeTraverse } from "../../../../../packages/motions/src/rope/internal/ropeTraverse";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A hand-over-hand traverse hangs the body below a level rope on the hang base:
 * the hands take the rope, the feet leave the floor one at a time, and the rear
 * hand passes the front one until the front hand reaches the end.
 *
 * An m-average performer stands at the origin facing +Z just behind a fixed 4 m
 * rope running along +X at 1.85 m, 0.2 m ahead, and traverses 1.2 m toward +X,
 * the performer's left.
 *
 * Scenarios:
 *
 * 1. The events run `grip`, `leftOff`, `hang`, then `move<k>` in order, the last
 *    at the end of the crossing.
 * 2. From the hang's key to the end, both toes stay at least 2 cm above the floor
 *    (the tucked hang clears it), on a 20 ms grid.
 * 3. At the end the right wrist, the front hand's, lies within 12 cm of the rope
 *    1.2 m along.
 * 4. A monkey crawl of the same 1.2 m ends lying along the rope: the head more
 *    than 0.3 m beyond the hips toward +X, the hips below the rope and both
 *    toes within 15 cm of its height on separate foot-length sections.
 * 5. A traverse past the rope's end is refused on `along`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the event order, the floor clearance, the end grip and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the traverse on a typed rope prop and reads its postures by forward kinematics.
 * @evidence contracts/development/testing.md#independent-expectations The rope point is the stated 1.2 m along the rope's +X at its 1.85 m height and 0.2 m depth; the floor is y = 0.
 */
export async function test_motions_rope_traverse(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bar: IAutoMovieAffordance = {
    id: "line",
    kind: "bar",
    extent: null,
    frame: {
      translation: { x: 0, y: 1.85, z: 0.2 },
      rotation: AutoMovieEngineQuaternion.identity(),
      scale: { x: 1, y: 1, z: 1 },
    },
    length: 4,
  };
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const rope: IAutoMovieMotionHumanProp = {
    subject: "rope",
    fixed: true,
    frame,
    points: {},
    affordances: [bar],
  };
  function context(
    along: number,
    style?: IAutoMovieMotionHumanRope.Traverse,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams> {
    const placed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams> =
      motionActionContext<IAutoMovieMotionHumanRope.IParams>(
        body,
        { kind: "traverse", rope: "rope", line: "line", along, style },
        { props: [rope] },
      );
    // The rope stands still: its line's world frame is the bar's own.
    return {
      ...placed,
      prop: (name: string): IAutoMovieMotionHumanPropReader => ({
        ...placed.prop(name),
        site: (): IAutoMovieRigidTransform => ({
          position: bar.frame.translation,
          rotation: bar.frame.rotation,
        }),
      }),
    };
  }
  const traverse = (
    c: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams>,
  ): IAutoMovieMotionHumanActionPlan =>
    ropeTraverse(c, c.params as IAutoMovieMotionHumanRope.ITraverseRope);

  const plan: IAutoMovieMotionHumanActionPlan = traverse(context(1.2));
  const names: string[] = plan.events.map(
    (e: IAutoMovieMotionEvent): string => e.name,
  );
  const at = (name: string): number =>
    plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)!
      .share * plan.duration;
  const moves: string[] = names.filter((n: string): boolean =>
    n.startsWith("move"),
  );
  TestValidator.predicate(
    "the traverse takes the rope, leaves the floor, then moves hand over hand to the end",
    at("grip") < at("leftOff") &&
      at("leftOff") < at("hang") &&
      moves.length > 0 &&
      at(moves[0]!) > at("hang") &&
      nclose(at(moves.at(-1)!), plan.duration, 1e-9),
  );

  function joint(
    seconds: number,
    bone: "leftToes" | "rightToes" | "rightHand",
  ): IAutoMovieVector3 {
    return poseBones(
      body,
      resolveHumanPosture(body, plan.posture(seconds)),
    ).get(bone)!.worldPosition;
  }
  const grid: number[] = [];
  for (let s: number = at("hang"); s <= plan.duration; s += 0.02) grid.push(s);
  TestValidator.predicate(
    "both toes stay clear of the floor while the body hangs",
    grid.every(
      (s: number): boolean =>
        joint(s, "leftToes").y >= 0.02 && joint(s, "rightToes").y >= 0.02,
    ),
  );
  TestValidator.predicate(
    "the front wrist ends by the rope 1.2 m along",
    AutoMovieEngineVector3.distance(joint(plan.duration, "rightHand"), {
      x: 1.2,
      y: 1.85,
      z: 0.2,
    }) < 0.12,
  );

  // A monkey crawl ends lying along the rope under it: the head toward the
  // travel (+X) beyond the hips, the hips below the rope, both toes by it.
  const monkey: IAutoMovieMotionHumanActionPlan = traverse(
    context(1.2, "monkey"),
  );
  const crawled: ReturnType<typeof poseBones> = poseBones(
    body,
    resolveHumanPosture(body, monkey.posture(monkey.duration)),
  );
  const head: IAutoMovieVector3 = crawled.get("head")!.worldPosition;
  const hips: IAutoMovieVector3 = crawled.get("hips")!.worldPosition;
  const left: IAutoMovieVector3 = crawled.get("leftToes")!.worldPosition;
  const right: IAutoMovieVector3 = crawled.get("rightToes")!.worldPosition;
  TestValidator.predicate(
    "a monkey crawl lies along the rope, head toward the travel, toes hooked on it",
    head.x > hips.x + 0.3 &&
      hips.y < 1.85 &&
      nclose(right.x - left.x, body.measure.footLength, 0.02) &&
      [left, right].every(
        (toe: IAutoMovieVector3): boolean => Math.abs(toe.y - 1.85) < 0.15,
      ),
  );
  let refused: boolean = false;
  try {
    traverse(context(3));
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refused = error.axis === "along";
  }
  TestValidator.predicate("a traverse past the rope's end is refused", refused);
}
