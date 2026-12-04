import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { admitHumanInputs } from "../../../../../packages/motions/src/internal/part-composition/admitHumanInputs";
import { joinHumanParts } from "../../../../../packages/motions/src/internal/part-composition/joinHumanParts";
import { prepareHumanPart } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPart";

/**
 * `prepareHumanPart` fills a command's lists, and `joinHumanParts` joins parts
 * in order, sharing inputs by name and ending on the last `ends`.
 *
 * Scenarios:
 *
 * 1. A part from events alone holds empty other lists and no `ends`.
 * 2. Two parts join their events and cues in order and their one shared input
 *    once.
 * 3. The last part with `ends` decides it.
 * 4. Input admission refuses a reused name with a different delay.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Joins typed parts through joinHumanParts and reads every list.
 * @evidence contracts/development/testing.md#independent-expectations Expected lists are the literal inputs in order.
 */
export function test_motions_compose_prepared_join(): void {
  // 1. A part from events alone.
  const first: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    events: [{ name: "reach", time: 0.25 }],
    inputs: [partner("partner")],
  });
  TestValidator.equals("part", first, {
    tracks: [],
    inputs: [partner("partner")],
    events: [{ name: "reach", time: 0.25 }],
    contacts: [],
    claims: [],
    defaults: [],
    variations: [],
    holds: [],
    wears: [],
    mounts: [],
    drives: [],
    launches: [],
    cues: [],
    weapons: [],
    modifiers: [],
    limits: [],
    forces: [],
    flights: 0,
  });

  // 2. and 3. Two parts in order.
  const second: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    events: [{ name: "taken", time: 0.75 }],
    inputs: [partner("partner")],
    cues: [{ entity: "bob", name: "flinch", time: 1 }],
    ends: { kind: "standing" },
  });
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    first,
    second,
    prepareHumanPart({}),
  ]);
  TestValidator.equals(
    "events",
    joined.events.map((e: { name: string }): string => e.name),
    ["reach", "taken"],
  );
  TestValidator.equals("inputs", joined.inputs, [partner("partner")]);
  TestValidator.equals("cues", joined.cues.length, 1);
  TestValidator.equals("ends", joined.ends, second.ends);

  // 4. One name, two delays. Authoring admits inputs before joining parts.
  TestValidator.error("conflict", (): void =>
    admitHumanInputs(
      "parts[0]",
      prepareHumanPart({
        inputs: [{ ...partner("partner"), delay: 0.1 }],
      }),
      [first],
    ),
  );
}

function partner(name: string): IAutoMovieMotionHumanPreparedInput {
  return { name, target: { type: "root", entity: "bob" } };
}
