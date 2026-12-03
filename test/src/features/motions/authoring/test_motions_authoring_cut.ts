import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCut } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";

/**
 * A law's cut table: each row is the interrupt row the vocabulary reads,
 * grouped by its target, and the table refuses a target cut over overlapping
 * windows or a row outside its action.
 *
 * Scenarios:
 *
 * 1. A row into `walk` from share 0.6 to 1, inertialized with a 0.15 s blend
 *    and entered at 0, becomes the same row without its target.
 * 2. A table of that row, an `any` row named by events (`release` to `end`)
 *    and an abutting `walk` row (0.2 to 0.6) groups them by target in order.
 * 3. Two `walk` rows over 0.2 to 0.7 and 0.6 to 1 are refused as `cut` on
 *    `rows[1]`; two `any` rows naming the same events are refused alike.
 * 4. A window share of 1.2 is refused on `window.end`, a window closing
 *    before it opens on `window.end`, an entry of -0.1 on `entry` and a
 *    negative blend on `blend`.
 * 5. A named row (`fromStroke`, `deliberate`, kind and entry left out) is the
 *    inertialized row from the `stroke` instant to the end, entered at 0, its
 *    blend the `cut.deliberate` default; each named window opens where its
 *    name says and every named blend is its default's seconds, slowest last.
 *
 * Determinism: rows are declarations; no seed or skill is read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the row, the grouping, the overlap rule and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Builds rows and tables and reads their output and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The expected rows are the inputs without their targets; the overlaps are decided by hand from the windows.
 */
export function test_motions_authoring_cut(): void {
  const walk: IAutoMovieMotionHumanCut.IRow = {
    target: "walk",
    window: { start: 0.6, end: 1 },
    kind: "inertialize",
    entry: 0,
    blend: 0.15,
  };
  TestValidator.equals(
    "a row is the interrupt row without its target",
    AutoMovieMotionHumanCut.row(walk),
    {
      window: { start: 0.6, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.15,
    },
  );

  const anyRow: IAutoMovieMotionHumanCut.IRow = {
    target: "any",
    window: { start: "release", end: "end" },
    kind: "inertialize",
    entry: 0,
  };
  const early: IAutoMovieMotionHumanCut.IRow = {
    ...walk,
    window: { start: 0.2, end: 0.6 },
  };
  TestValidator.equals(
    "a table groups the rows by target in order",
    AutoMovieMotionHumanCut.table({ rows: [walk, anyRow, early] }),
    {
      walk: [
        AutoMovieMotionHumanCut.row(walk),
        AutoMovieMotionHumanCut.row(early),
      ],
      any: [AutoMovieMotionHumanCut.row(anyRow)],
    },
  );

  const refusal = (run: () => unknown): IAutoMovieMotionHumanRefusal | null => {
    try {
      run();
    } catch (error: unknown) {
      if (error instanceof AutoMovieMotionHumanRefusal) return error;
      throw error;
    }
    return null;
  };
  const overlapping = refusal(() =>
    AutoMovieMotionHumanCut.table({
      rows: [
        { ...walk, window: { start: 0.2, end: 0.7 } },
        { ...walk, window: { start: 0.6, end: 1 } },
      ],
    }),
  );
  const named = refusal(() =>
    AutoMovieMotionHumanCut.table({ rows: [anyRow, { ...anyRow, entry: 0.5 }] }),
  );
  TestValidator.predicate(
    "overlapping windows on one target are refused",
    overlapping?.kind === "cut" &&
      overlapping.axis === "rows[1]" &&
      named?.kind === "cut" &&
      named.axis === "rows[1]",
  );

  const axes: (string | undefined)[] = [
    refusal(() =>
      AutoMovieMotionHumanCut.row({ ...walk, window: { start: 0.5, end: 1.2 } }),
    )?.axis,
    refusal(() =>
      AutoMovieMotionHumanCut.row({ ...walk, window: { start: 0.8, end: 0.4 } }),
    )?.axis,
    refusal(() => AutoMovieMotionHumanCut.row({ ...walk, entry: -0.1 }))?.axis,
    refusal(() => AutoMovieMotionHumanCut.row({ ...walk, blend: -1 }))?.axis,
  ];
  TestValidator.equals("each row refusal on its axis", axes, [
    "window.end",
    "window.end",
    "entry",
    "blend",
  ]);

  TestValidator.equals(
    "a named row resolves to the plain row",
    AutoMovieMotionHumanCut.row({
      target: "walk",
      window: "fromStroke",
      blend: "deliberate",
    }),
    {
      window: { start: "stroke", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanDefaults.ENTRIES["cut.deliberate"].value as number,
    },
  );
  const WINDOWS: readonly IAutoMovieMotionHumanCut.Window[] = [
    "anytime",
    "fromStroke",
    "fromStrokeEnd",
    "fromRelax",
  ];
  TestValidator.equals(
    "each named window opens where its name says",
    WINDOWS.map(
      (window: IAutoMovieMotionHumanCut.Window) =>
        AutoMovieMotionHumanCut.row({ target: "any", window }).window,
    ),
    [
      { start: 0, end: 1 },
      { start: "stroke", end: 1 },
      { start: "strokeEnd", end: 1 },
      { start: "relax", end: 1 },
    ],
  );
  const BLENDS: readonly IAutoMovieMotionHumanCut.Blend[] = [
    "reflex",
    "quick",
    "smooth",
    "deliberate",
  ];
  const seconds: number[] = BLENDS.map(AutoMovieMotionHumanCut.blend);
  TestValidator.predicate(
    "every named blend is its default's seconds, slowest last",
    BLENDS.every(
      (name: IAutoMovieMotionHumanCut.Blend, i: number): boolean =>
        seconds[i] === AutoMovieMotionHumanDefaults.ENTRIES[`cut.${name}`].value,
    ) &&
      seconds.every((s: number, i: number): boolean => i === 0 || s > seconds[i - 1]!),
  );
}
