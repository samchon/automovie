import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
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
import { ropeSupport } from "../../../../../packages/motions/src/rope/internal/ropeSupport";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * An upright rope climb on the hang base: the hands take the rope, the feet
 * lock it below them one foot at a time, and each cycle the lower hand passes
 * the upper while the lock is drawn up.
 *
 * An m-average performer stands at the origin facing +Z before a fixed 6 m
 * upright rope 0.25 m ahead, and climbs 0.6 m.
 *
 * Scenarios:
 *
 * 1. The events run `floor`, `grip`, the lock's first foot `lockLeft`, then
 *    `lock`, each later than the one before, and the last event closes the
 *    climb.
 * 2. From `lock` to the end, both toes stay at least 5 cm above the floor
 *    (the lock carries the body), on a 20 ms grid.
 * 3. Between `lock` and the end, at least three limbs hold the rope at every
 *    sample: two hands and a foot.
 * 4. A rise past the rope's top is refused on `rise`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the event order, the lock's floor clearance, three points on the rope and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the climb on a typed rope prop and reads its postures and windows.
 * @evidence contracts/development/testing.md#independent-expectations The floor is y = 0; three of four limbs hold between moves by the one-limb-at-a-time rule.
 */
export async function test_motions_rope_upright(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // An upright bar: its +X turned onto world +Y, centred 3 m up.
  const bar: IAutoMovieAffordance = {
    id: "line",
    kind: "bar",
    extent: null,
    frame: {
      translation: { x: 0, y: 3, z: 0.25 },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, 90),
      scale: { x: 1, y: 1, z: 1 },
    },
    length: 6,
  };
  const rope: IAutoMovieMotionHumanProp = {
    subject: "rope",
    fixed: true,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: [bar],
  };
  function context(
    rise: number,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams> {
    const placed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams> =
      motionActionContext<IAutoMovieMotionHumanRope.IParams>(
        body,
        { kind: "climb", rope: "rope", line: "line", rise },
        { props: [rope] },
      );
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
  function climb(rise: number): IAutoMovieMotionHumanActionPlan {
    const c: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams> =
      context(rise);
    return ropeSupport.upright(c, c.params as IAutoMovieMotionHumanRope.IClimb);
  }

  const plan: IAutoMovieMotionHumanActionPlan = climb(0.6);
  const at = (name: string): number =>
    plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)!
      .share * plan.duration;
  const last: string = plan.events.at(-1)!.name;
  TestValidator.predicate(
    "the climb stands, grips, locks one foot then the other, and ends on its last move",
    at("floor") < at("grip") &&
      at("grip") < at("lockLeft") &&
      at("lockLeft") < at("lock") &&
      nclose(at(last), plan.duration, 1e-9),
  );

  function toes(seconds: number): IAutoMovieVector3[] {
    const bones: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, plan.posture(seconds)),
    );
    return [bones.get("leftToes")!.worldPosition, bones.get("rightToes")!.worldPosition];
  }
  const grid: number[] = [];
  for (let s: number = at("lock"); s <= plan.duration; s += 0.02) grid.push(s);
  TestValidator.predicate(
    "the lock carries the body clear of the floor",
    grid.every((s: number): boolean =>
      toes(s).every((p: IAutoMovieVector3): boolean => p.y >= 0.05),
    ),
  );
  const limbs: readonly IAutoMovieMotionHumanContactWindow["part"][] = [
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ];
  TestValidator.predicate(
    "three limbs hold the rope at every sample after the lock",
    grid.every(
      (s: number): boolean =>
        limbs.filter((part: IAutoMovieMotionHumanContactWindow["part"]) =>
          plan.contacts.some(
            (w: IAutoMovieMotionHumanContactWindow): boolean =>
              w.part === part &&
              w.from * plan.duration <= s + 1e-9 &&
              s <= w.to * plan.duration + 1e-9,
          ),
        ).length >= 3,
    ),
  );

  let refused: boolean = false;
  try {
    climb(10);
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    refused = error.axis === "rise";
  }
  TestValidator.predicate("a rise past the rope's top is refused", refused);
}
