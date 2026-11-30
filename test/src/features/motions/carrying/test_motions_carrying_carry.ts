import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarry,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { carry } from "../../../../../packages/motions/src/carrying/internal/carry";
import { loadedWalkPace } from "../../../../../packages/motions/src/carrying/internal/loadedWalkPace";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

namespace part_loaded_walk_pace {
  /** Rounding of one quotient and product, unitless. */
  const ROUNDING: number = 1e-12;

  /**
   * `loadedWalkPace` is the share of the unloaded walking speed kept under a
   * load of a share of the body's mass (Middleton et al. 2022, Table 2):
   * unchanged to a fifth, 4.6 / 4.75 at two fifths, linear between and held
   * beyond.
   *
   * Scenarios:
   *
   * 1. No load and a fifth keep the whole speed.
   * 2. Two fifths and more keep 4.6 / 4.75.
   * 3. Three tenths, half way, keep the mean of the two.
   */
  export function verify(): void {
    const loaded: number = 4.6 / 4.75;
    TestValidator.predicate(
      "light loads",
      nclose(loadedWalkPace(0), 1, ROUNDING) &&
        nclose(loadedWalkPace(0.2), 1, ROUNDING),
    );
    TestValidator.predicate(
      "two fifths and more",
      nclose(loadedWalkPace(0.4), loaded, ROUNDING) &&
        nclose(loadedWalkPace(0.9), loaded, ROUNDING),
    );
    TestValidator.predicate(
      "half way",
      nclose(loadedWalkPace(0.3), (1 + loaded) / 2, ROUNDING),
    );
  }
}

namespace part_planned_carry {
  /** Rounding of sums of a few seconds, seconds. */
  const SECONDS: number = 1e-9;

  /**
   * A planned carry 2.5 m ahead: the travelling base's walk sized by the route,
   * the hold grown in by `held`, the free arm yielded, and the trunk leaning
   * away from the load.
   *
   * An m-average performer stands at the origin facing +Z and carries a load of
   * 0.15 of the body's mass to (0, 0, 2.5).
   *
   * Scenarios:
   *
   * 1. The plan lasts the route's seconds: `AutoMovieMotionHumanBase.route` to the
   *    same point, facing along the way, in the manner slowed by
   *    `loadedWalkPace(0.15)`, gives the same seconds.
   * 2. `held` falls at the defaults key `carry.ramp`, or at half the walk's last
   *    footfall when that is sooner, and the walk's `lastFootfall` is in the
   *    plan's events.
   * 3. A right-hand load yields the head and the left arm and hand; a box in both
   *    hands yields only the head.
   * 4. Against the same walk with no load, at the walk's last footfall, the chest
   *    bends to the left (its second angle lower) under a right-hand load and
   *    back (its first angle lower) under a box, and forward (its first angle
   *    higher) over a pushed cart.
   * 5. The same parameters twice give identical samples, read forward or backward.
   * 6. A load of 0.3 of the body's mass is refused on `load`.
   */
  export async function verify(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    function context(
      params: IAutoMovieMotionHumanCarry.IParams,
    ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarry.IParams> {
      return motionActionContext(body, params);
    }
    function params(
      kind: IAutoMovieMotionHumanCarry.How,
      load: number,
    ): IAutoMovieMotionHumanCarry.IParams {
      return { to: { x: 0, y: 0, z: 2.5 }, kind, hand: "right", load };
    }
    const bag: IAutoMovieMotionHumanCarry.IParams = params("oneHand", 0.15);
    const bagContext: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarry.IParams> =
      context(bag);
    const plan: IAutoMovieMotionHumanActionPlan = carry.plan(bagContext);

    // The route the law walks, rebuilt from the contract: facing +Z, the walk
    // slowed by the load.
    const route: IAutoMovieMotionHumanBase.IRoute = {
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 0, z: 2.5 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      manner: { pace: loadedWalkPace(0.15) },
    };
    const routed: IAutoMovieMotionHumanBase.IRouted =
      AutoMovieMotionHumanBase.route(bagContext, route);
    TestValidator.predicate(
      "the carry lasts the route's walk",
      nclose(plan.duration, routed.seconds, SECONDS),
    );
    function at(
      of: IAutoMovieMotionHumanActionPlan,
      name: string,
    ): number | undefined {
      const event: IAutoMovieMotionEvent | undefined = of.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === name,
      );
      return event === undefined ? undefined : event.share * of.duration;
    }
    const ramp: number = Math.min(
      AutoMovieMotionHumanDefaults.number(bagContext, { key: "carry.ramp" })
        .value,
      routed.lastFootfall / 2,
    );
    TestValidator.predicate(
      "the hold is taken at held and the walk's footfalls are kept",
      nclose(at(plan, "held")!, ramp, SECONDS) &&
        nclose(at(plan, "lastFootfall")!, routed.lastFootfall, SECONDS),
    );
    const box: IAutoMovieMotionHumanActionPlan = carry.plan(
      context(params("twoHands", 0.15)),
    );
    TestValidator.equals(
      "a bag yields the free arm; a box only the head",
      [plan.yields, box.yields],
      [["head", "leftArm", "leftHand"], ["head"]],
    );

    // Each load's chest against the underlying walk at its last footfall.
    // The base prepares the route once and supplies the unloaded reference.
    function chest(
      of: IAutoMovieMotionHumanActionPlan,
      seconds: number,
    ): readonly [number, number, number] {
      return of.posture(seconds).joints.chest ?? [0, 0, 0];
    }
    const free: IAutoMovieMotionHumanActionPlan =
      AutoMovieMotionHumanBase.travel(bagContext, {
        ...route,
        phases: AutoMovieMotionHumanPhases.sequence(bagContext, {
          phases: [{ name: "walk", length: routed.seconds, fixed: true }],
        }),
        from: "start",
        to: "end",
      });
    const t: number = routed.lastFootfall;
    const baseline: readonly [number, number, number] = chest(free, t);
    function against(
      loaded: IAutoMovieMotionHumanActionPlan,
    ): readonly [number, number] {
      const current: readonly [number, number, number] = chest(loaded, t);
      return [current[0] - baseline[0], current[1] - baseline[1]];
    }
    TestValidator.predicate(
      "the trunk leans away from a bag, back from a box and into a push",
      against(plan)[1] < 0 &&
        against(box)[0] < 0 &&
        against(carry.plan(context(params("push", 0.15))))[0] > 0,
    );

    // Determinism: a second plan, read backward, gives the same samples.
    const again: IAutoMovieMotionHumanActionPlan = carry.plan(context(bag));
    const seconds: number[] = Array.from(
      { length: 9 },
      (_: unknown, i: number): number => (i / 8) * plan.duration,
    );
    TestValidator.equals(
      "the same carry twice, read in either order, gives the same samples",
      JSON.stringify(seconds.map((s: number) => plan.posture(s))),
      JSON.stringify(
        [...seconds]
          .reverse()
          .map((s: number) => again.posture(s))
          .reverse(),
      ),
    );

    let axis: string | undefined;
    try {
      carry.plan(context(params("oneHand", 0.3)));
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      axis = error.axis;
    }
    TestValidator.equals("a load beyond a quarter is refused", axis, "load");
  }
}

/**
 * `carry`'s unit contract: the pace a load keeps and a planned carry over the
 * travelling base.
 *
 * Its parts, each documented with its own scenarios:
 *
 * - `part_loaded_walk_pace`: the cited share of the walking speed a load keeps.
 * - `part_planned_carry`: the walk's length, the hold's instant, the yields, the
 *   trunk's lean, determinism and the load's refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the route, the hold's instant, the yielded channels, the lean's direction per load and the refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans carries through the law on a fixture body and reads their duration, events, yields and postures.
 * @evidence contracts/development/testing.md#independent-expectations The duration is recomputed through Base.route, the hold's instant from the defaults key, the lean's sign from the load's side against an unloaded walk, and the pace from the cited endpoints.
 */
export async function test_motions_carrying_carry(): Promise<void> {
  part_loaded_walk_pace.verify();
  await part_planned_carry.verify();
}
