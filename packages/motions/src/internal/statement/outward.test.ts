import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { after } from "./after";
import { edge } from "./edge";
import { outward } from "./outward";

const named = (id: string, pass?: number): IAutoMovieInstantReference => ({ type: "instant", id, ...(pass === undefined ? {} : { pass }) });

/** A group whose cycle declares `low` and whose own statements name what `after` gives. */
const group = (reference: IAutoMovieInstantReference): IAutoMovieStagingGroup => ({
  type: "group", id: "act",
  statements: [
    {
      type: "cycle", id: "pass", from: named("begin"), until: { type: "passes", count: 2 }, period: { least: 1, most: 1 },
      members: [{ phase: 0, statements: [after("low", edge("pass", "begin"), 0.5)] }],
    },
    after("names", reference, 0),
    { type: "instant", id: "free" },
  ],
});

describe("Data that is read from one scope further in", (): void => {
  test.each([
    ["a name outside of the data leaves one more scope", named("begin"), named("../begin")],
    ["a name of the data stays", named("pass"), named("pass")],
    ["a name inside a cycle of the data stays when it states its pass", named("low", 1), named("low", 1)],
    ["the same name without a pass points out of the data", named("low"), named("../low")],
    ["a name with a pass that no cycle of the data has points out of it", named("high", 0), named("../high", 0)],
  ] as const)("%s", (_, given, expected): void => {
    const names = outward(group(given)).statements[1];
    assert.ok(names?.type === "instant");
    assert.deepEqual(names.bounds?.[0]?.after, expected);
  });

  test("a direction of a relation names that relation from further in", (): void => {
    assert.deepEqual(outward({ type: "direction", relation: "rails", direction: "y" }), { type: "direction", relation: "../rails", direction: "y" });
  });

  test("a moment that states only its id keeps it", (): void => {
    assert.deepEqual(outward(group(named("begin"))).statements[2], { type: "instant", id: "free" });
  });
});
