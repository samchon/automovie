import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionStride,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A gait table gives each effector one stance window per turn regardless of
 * how many pairs it has. Those windows determine the displayed supports.
 *
 * Scenarios:
 *
 * 1. A single pair alternates its two feet. The two-pair Cheetah trot keeps
 *    its left-front/right-hind and right-front/left-hind groups and offsets.
 * 2. Three and four pairs in alternating groups keep exactly three and four
 *    feet planted respectively, including at touchdown and lift-off.
 * 3. Five pairs step from hind to front with an eighth-turn lag. Stances
 *    cross the stride wrap with a three-quarter-turn duty.
 * 4. Reusing an effector within one pair or across pairs identifies the
 *    repeated slot and reports that the effector may occur only once.
 *
 */
export function test_engine_motion_cycle_stride_pairs(): void {
  const pairs: readonly AutoMovieEngineMotionCycle.IMetachronalPair[] = [
    { left: "L1", right: "R1" },
    { left: "L2", right: "R2" },
    { left: "L3", right: "R3" },
    { left: "L4", right: "R4" },
    { left: "L5", right: "R5" },
  ];
  const cases: readonly ICase[] = [
    { name: "one pair", phases: [0, 0.5], lag: 0.5, duty: 0.5, planted: 1 },
    {
      name: "trot",
      phases: [0.5, 0, 0, 0.5],
      lag: 0.5,
      duty: 0.5,
      planted: 2,
    },
    {
      name: "tripod",
      phases: [0, 0.5, 0.5, 0, 0, 0.5],
      lag: 0.5,
      duty: 0.5,
      planted: 3,
    },
    {
      name: "tetrapod",
      phases: [0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5],
      lag: 0.5,
      duty: 0.5,
      planted: 4,
    },
    {
      name: "wave",
      phases: [0.5, 0, 0.375, 0.875, 0.25, 0.75, 0.125, 0.625, 0, 0.5],
      lag: 0.125,
      duty: 0.75,
    },
  ];
  const carrier: (t: number) => IAutoMovieTransform = (
    t: number,
  ): IAutoMovieTransform => ({
    translation: { x: 0, y: 0, z: t },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });

  for (const { name, phases, lag, duty, planted } of cases) {
    const timing: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
      AutoMovieEngineMotionCycle.metachronal({
        pairs: pairs.slice(0, phases.length / 2),
        lag,
        duty,
      });
    if (!timing.success) throw new Error(`${name}: ${timing.fix}`);
    const cycle: IAutoMovieMotionCycle.IPlanned =
      AutoMovieEngineMotionCycle.prepareFromTime({
        name,
        start: -1,
        frequency: 1,
        footfalls: timing.value,
      });
    const footfalls: readonly IAutoMovieMotionCycle.IFootfall[] =
      cycle.footfalls(0);
    TestValidator.equals(`${name} foot count`, footfalls.length, phases.length);
    const plans: IAutoMovieMotionStride.IPlan[] = footfalls.map(
      (
        footfall: IAutoMovieMotionCycle.IFootfall,
        index: number,
      ): IAutoMovieMotionStride.IPlan => {
        const pair: AutoMovieEngineMotionCycle.IMetachronalPair =
          pairs[Math.floor(index / 2)]!;
        const phase: number = phases[index]!;
        const effector: string = (index % 2 === 0 ? pair.left : pair.right)!;
        TestValidator.equals(
          `${name} effector ${index}`,
          footfall.effector,
          effector,
        );
        const result: IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure =
          AutoMovieEngineMotionStride.preparePlan({
            carrier,
            cycle,
            footfall,
            mount: { x: 0, y: 0, z: 0 },
            lift: 0.1,
            start: 0,
            end: 1,
          });
        if (!result.success)
          throw new Error(`${name} ${effector}: ${result.reason}`);
        const stance: IAutoMovieMotionStride.IStance | undefined =
          result.value.stances.find(
            (entry: IAutoMovieMotionStride.IStance): boolean =>
              entry.index === 1,
          );
        TestValidator.predicate(
          `${name} ${effector} stance window`,
          stance !== undefined &&
            nclose(stance.start, phase, 1e-12) &&
            nclose(stance.end, phase + duty, 1e-12),
        );
        return result.value;
      },
    );

    // Every possible transition lies on this grid, with samples on both sides.
    for (let step: number = 0; step <= 32; ++step) {
      const t: number = step / 32;
      const expected: boolean[] = phases.map(
        (phase: number): boolean => (t - phase + 1) % 1 < duty,
      );
      const actual: boolean[] = plans.map(
        (plan: IAutoMovieMotionStride.IPlan): boolean => plan.sample(t).planted,
      );
      TestValidator.equals(`${name} planted feet at ${t}`, actual, expected);
      if (planted !== undefined)
        TestValidator.equals(
          `${name} support count at ${t}`,
          actual.filter(Boolean).length,
          planted,
        );
    }
  }

  const samePair: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
    AutoMovieEngineMotionCycle.metachronal({
      pairs: [{ left: "L1", right: "L1" }],
      duty: 0.5,
      lag: 0.5,
    });
  TestValidator.predicate(
    "a repeated effector on the same pair is refused at its second slot",
    !samePair.success &&
      samePair.type === "pairs" &&
      samePair.axis === "pairs[0].right",
  );
  const acrossPairs: ReturnType<typeof AutoMovieEngineMotionCycle.metachronal> =
    AutoMovieEngineMotionCycle.metachronal({
      pairs: [pairs[0]!, pairs[1]!, { right: "L1" }],
      duty: 0.5,
      lag: 0.5,
    });
  TestValidator.predicate(
    "a repeated effector on a later pair is refused with the occurrence limit",
    !acrossPairs.success &&
      acrossPairs.type === "pairs" &&
      acrossPairs.axis === "pairs[2].right" &&
      acrossPairs.value === 2 &&
      acrossPairs.feasible?.maximum === 1 &&
      acrossPairs.feasible.unit === "occurrences",
  );
}

interface ICase {
  name: string;
  phases: readonly number[];
  lag: number;
  duty: number;
  planted?: number;
}
