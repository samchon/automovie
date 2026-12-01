import { TestValidator } from "@nestia/e2e";
import { AutoMovieCliTest } from "automovie";

/**
 * `automovie test` selects test files by basename without importing them.
 *
 * Scenarios:
 *
 * 1. Empty arguments select all; repeated include groups union, then
 *    exclusions apply; duplicate basenames share one selection.
 * 2. Unknown, valueless, blank, hyphen-led, positional and unmatched terms
 *    throw.
 * 3. Empty discovery and excluding every selected file throw.
 */
export function test_cli_test_selection(): void {
  const names: string[] = ["test_walk.ts", "test_turn.ts", "test_lift.ts"];

  // 1. Selection.
  TestValidator.equals(
    "default selection",
    [...AutoMovieCliTest.select([], names)],
    names,
  );
  TestValidator.equals(
    "include union and exclusion",
    [
      ...AutoMovieCliTest.select(
        ["--include", "walk", "turn", "--include=lift", "--exclude", "turn"],
        names,
      ),
    ],
    ["test_walk.ts", "test_lift.ts"],
  );
  TestValidator.equals(
    "exclude only",
    [...AutoMovieCliTest.select(["--exclude=lift"], names)],
    ["test_walk.ts", "test_turn.ts"],
  );
  TestValidator.equals(
    "duplicate basenames share selection",
    [
      ...AutoMovieCliTest.select(
        ["--include=walk"],
        ["test_walk.ts", "test_walk.ts"],
      ),
    ],
    ["test_walk.ts"],
  );
  TestValidator.equals("input unchanged", names, [
    "test_walk.ts",
    "test_turn.ts",
    "test_lift.ts",
  ]);

  // 2. Malformed or unmatched selections.
  for (const args of [
    ["--unknown"],
    ["walk"],
    ["--include"],
    ["--exclude"],
    ["--include="],
    ["--include", " "],
    ["--include=-walk"],
    ["--include", "--exclude=lift"],
    ["--include=missing"],
    ["--exclude=missing"],
  ])
    TestValidator.error(
      `invalid selection ${JSON.stringify(args)}`,
      (): Set<string> => AutoMovieCliTest.select(args, names),
    );

  // 3. Nothing selected.
  TestValidator.error(
    "excluding every match",
    (): Set<string> =>
      AutoMovieCliTest.select(["--include=walk", "--exclude=walk"], names),
  );
  TestValidator.error(
    "empty discovery",
    (): Set<string> => AutoMovieCliTest.select([], []),
  );
}
