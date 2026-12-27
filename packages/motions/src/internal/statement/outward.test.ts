import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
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
  test("a time shared by both bounds is not traversed to move the name beside it", (): void => {
    let reads: number = 0;
    const time = { type: "sum", terms: [{ get value(): number { ++reads; return 0.125; } }] } as const;
    const moved = outward.statements([after("next", named("begin"), time)]);
    assert.equal(reads, 0);
    const instant = moved[0]!;
    assert.ok(instant.type === "instant");
    const bound = instant.bounds![0]!;
    assert.deepEqual(bound.after, named("../begin"));
    assert.equal(bound.least, time);
    assert.equal(bound.most, time);
  });

  test("a group's track values stay unread and its planned end stays local", (): void => {
    let reads: number = 0;
    const base: IAutoMovieStagingGroup = group(named("last"));
    const series: IAutoMovieStagingGroup = {
      ...base,
      statements: [...base.statements, { type: "group", id: "way", statements: [] }],
      tracks: {
        body: "arm", from: "free", end: "last", into: "way", prefix: "axis", ramp: 0,
        source: {
          type: "intervals", change: 0.1, owns: [],
          shapes: { statements: [{ of: "turn", get value(): number { ++reads; return 1; } }] },
          cues: [{ shape: "statements", begin: 0.2, end: 0.8 }],
        },
      },
    };
    const nested: IAutoMovieStagingGroup = outward(series);
    assert.equal(reads, 0);
    assert.equal(nested.tracks, series.tracks);
    const names: IAutoMovieStagingStatement | undefined = nested.statements[1];
    assert.ok(names?.type === "instant");
    assert.deepEqual(names.bounds?.[0]?.after, named("last"));
  });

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

  test("the statements of a choice find each other, and what decides it stands outside", (): void => {
    const [chosen] = outward.statements([{
      type: "choice", id: "ends", at: named("begin"),
      groups: [{ id: "one", when: { type: "active", statement: "holds" }, statements: [{ type: "instant", id: "holds" }, after("names", named("holds"), 0), after("leaves", named("begin"), 0)] }],
    }]);
    assert.ok(chosen?.type === "choice");
    const [one] = chosen.groups;
    assert.deepEqual([chosen.at, one!.when], [named("../begin"), { type: "active", statement: "../holds" }]);
    assert.deepEqual(one!.statements.map((statement) => (statement.type === "instant" ? statement.bounds?.[0]?.after : null)), [undefined, named("holds"), named("../begin")]);
  });

  test("a base names the statements that are silent for it from further in", (): void => {
    const base = { type: "base", frame: { type: "body", body: "arm" }, without: ["defends", "../walks"] } as const;
    assert.deepEqual(outward(base), { ...base, without: ["../defends", "../../walks"] });
  });

  test("a direction of a relation names that relation from further in", (): void => {
    assert.deepEqual(outward({ type: "direction", relation: "rails", direction: "y" }), { type: "direction", relation: "../rails", direction: "y" });
  });

  test("only what holds a name that points out of the data is copied", (): void => {
    const own: IAutoMovieStagingGroup = group(named("pass"));
    const [cycle, , free] = own.statements;
    // Its cycle begins at a moment outside, so the group and the cycle change and what is inside the cycle does not.
    const moved: IAutoMovieStagingGroup = outward(own);
    const [movedCycle, , movedFree] = moved.statements;
    assert.ok(cycle?.type === "cycle" && movedCycle?.type === "cycle");
    assert.deepEqual(movedCycle.from, named("../begin"));
    assert.equal(movedCycle.members, cycle.members);
    assert.equal(movedFree, free);
    const inside: IAutoMovieStagingGroup = { ...own, statements: [...own.statements, { type: "instant", id: "begin" }] };
    assert.equal(outward(inside), inside);
  });

  test("a moment that states only its id keeps it", (): void => {
    assert.deepEqual(outward(group(named("begin"))).statements[2], { type: "instant", id: "free" });
  });
});
