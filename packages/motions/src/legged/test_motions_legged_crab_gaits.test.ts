import type { IAutoMovieMotionCycle } from "@automovie/interface";
import { AutoMovieMotionCrab } from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Stage eight crab footfalls on a constant-frequency stride clock.
 *
 * Scenarios:
 * 1. Alternating tetrapod timing switches between two written groups of four
 *    feet at half-second intervals on a one-hertz clock.
 * 2. Metachronal timing advances by an eighth of a turn per pair and uses
 *    authored right-side opposition. An entry offset shifts the cue time.
 * 3. The clock holds outside the window and replays after out-of-order reads.
 *    An opposition of one is refused next to the admitted value 0.999.
 */
export function test_motions_legged_crab_gaits(): void {
  const props: AutoMovieMotionCrab.IAlternatingTetrapod = {
    pairs: [
      { left: "L1", right: "R1" },
      { left: "L2", right: "R2" },
      { left: "L3", right: "R3" },
      { left: "L4", right: "R4" },
    ],
    start: 3,
    end: 5,
    frequency: 1,
    duty: 0.5,
  };
  const tetrapod: AutoMovieMotionCrab.IResult =
    AutoMovieMotionCrab.alternatingTetrapod(props);
  if (!tetrapod.success) throw new Error(tetrapod.fix);

  const stride: IAutoMovieMotionCycle.IPlanned = tetrapod.value;
  const alternating: readonly IAutoMovieMotionCycle.IFootfall[] =
    stride.footfalls(3);
  assert.deepEqual(stride.name, "stride", "named stride clock");
  assert.deepEqual(
    alternating
    .filter(({ touchdown }): boolean => nclose(touchdown, 0))
    .map(({ effector }): string => effector),
    ["R1", "L2", "R3", "L4"],
    "hind left's group bears at stride phase zero",
  );
  assert.deepEqual(
    alternating
    .filter(({ touchdown }): boolean => nclose(touchdown, 0.5))
    .map(({ effector }): string => effector),
    ["L1", "R2", "L3", "R4"],
    "the opposite group takes over halfway through the stride",
  );
  assert.ok(
    nclose(stride.when(0.5), 3.5) &&
    nclose(stride.when(1.5), 4.5) &&
    alternating.every(({ duty }): boolean => nclose(duty, 0.5)),
    "half-stride support changes fall at 3.5 and 4.5 seconds",
  );

  const waveProps: AutoMovieMotionCrab.IMetachronal = {
    ...props,
    duty: 0.75,
    lag: 0.125,
    opposition: 0.375,
    offset: 0.125,
    frequency: 2,
  };
  const wave: AutoMovieMotionCrab.IResult =
    AutoMovieMotionCrab.metachronal(waveProps);
  if (!wave.success) throw new Error(wave.fix);
  const plan: IAutoMovieMotionCycle.IPlanned = wave.value;
  const expected: readonly (readonly [string, number])[] = [
    ["L1", 0.375],
    ["R1", 0.75],
    ["L2", 0.25],
    ["R2", 0.625],
    ["L3", 0.125],
    ["R3", 0.5],
    ["L4", 0],
    ["R4", 0.375],
  ];
  const cue: number = plan.when(0.375);
  const footfalls: readonly IAutoMovieMotionCycle.IFootfall[] =
    plan.footfalls(cue);
  assert.ok(
    nclose(cue, 3.125) &&
    footfalls.length === expected.length &&
    expected.every(([id, phase], i): boolean => footfalls[i]!.effector === id &&
        nclose(footfalls[i]!.touchdown, phase) &&
        nclose(footfalls[i]!.duty, 0.75)),
    "the wave preserves the written footfall table and entry offset",
  );
  assert.ok(
    nclose(plan.phase(6), 0.125) &&
    nclose(plan.phase(2), 0.125) &&
    plan.period(6) === Infinity &&
    plan.period(2) === Infinity &&
    nclose(plan.phase(cue), 0.375),
    "held clock endpoints and cue replay",
  );

  const adjacent: AutoMovieMotionCrab.IResult =
    AutoMovieMotionCrab.metachronal({ ...waveProps, opposition: 0.999 });
  const refused: AutoMovieMotionCrab.IResult =
    AutoMovieMotionCrab.metachronal({ ...waveProps, opposition: 1 });
  assert.ok(
    adjacent.success && !refused.success && refused.axis === "opposition",
    "the wave refuses a full turn of opposition",
  );
}
