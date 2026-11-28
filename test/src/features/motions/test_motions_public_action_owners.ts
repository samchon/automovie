import * as motions from "@automovie/motions";
import {
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanChain,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * Every shipped action is discoverable through the public entry.
 *
 * Scenarios:
 *
 * 1. Each action of `AutoMovieMotionHumanActions` is a closed chain method or a
 *    law a public `AutoMovieMotionHuman*` owner exports under its own name, so
 *    the reference never falls back to a generic page.
 * 2. The modern instrument owner exports `bowViolin`, which the reference lost
 *    when it matched only legacy `Human*` names.
 */
export function test_motions_public_action_owners(): void {
  const chain: Readonly<Record<string, unknown>> =
    AutoMovieMotionHumanChain.subject("a") as unknown as Readonly<
      Record<string, unknown>
    >;
  const owned: Set<string> = new Set();
  for (const [key, value] of Object.entries(
    motions as Readonly<Record<string, unknown>>,
  )) {
    if (
      !key.startsWith("AutoMovieMotionHuman") ||
      typeof value !== "object" ||
      value === null
    )
      continue;
    for (const [member, law] of Object.entries(
      value as Readonly<Record<string, unknown>>,
    ))
      if (
        typeof law === "object" &&
        law !== null &&
        (law as { name?: unknown }).name === member &&
        typeof (law as { plan?: unknown }).plan === "function"
      )
        owned.add(member);
  }
  const orphans: string[] = Object.keys(AutoMovieMotionHumanActions).filter(
    (name: string): boolean =>
      typeof chain[name] !== "function" && !owned.has(name),
  );
  TestValidator.equals("actions without a public route", orphans, []);
  TestValidator.predicate(
    "the instrument owner exports the violin stroke",
    owned.has("bowViolin"),
  );
}
