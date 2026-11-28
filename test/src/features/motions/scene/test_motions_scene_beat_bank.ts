import { AutoMovieMotionHumanScene } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { SCENE_BEAT_BANK } from "./internal/SCENE_BEAT_BANK";

/**
 * The frozen beat bank keeps its classification and names a shipped template
 * for every beat it calls installed.
 *
 * Scenarios:
 *
 * 1. Beat ids are unique.
 * 2. Every installed beat names a template the public owner ships, and no other
 *    beat names one.
 * 3. The classification counts of the frozen bank are unchanged.
 */
export function test_motions_scene_beat_bank(): void {
  TestValidator.equals(
    "beat ids are unique",
    new Set(
      SCENE_BEAT_BANK.map((beat: SCENE_BEAT_BANK.IBeat): string => beat.id),
    ).size,
    SCENE_BEAT_BANK.length,
  );
  TestValidator.predicate(
    "installed beats, and only they, name a shipped template",
    SCENE_BEAT_BANK.every((beat: SCENE_BEAT_BANK.IBeat): boolean =>
      beat.status === "installed"
        ? beat.template !== undefined &&
          AutoMovieMotionHumanScene[beat.template] !== undefined
        : beat.template === undefined,
    ),
  );
  const counts: Record<SCENE_BEAT_BANK.Status, number> = {
    installed: 0,
    composable: 0,
    discovery: 0,
    capability: 0,
  };
  for (const beat of SCENE_BEAT_BANK) ++counts[beat.status];
  TestValidator.equals("the frozen classification", counts, {
    installed: 15,
    composable: 6,
    discovery: 0,
    capability: 1,
  });
}
