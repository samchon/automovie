import type { IAutoMovieStagingGroup, IAutoMovieStagingInstant } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { after } from "../../statement/after";
import { at } from "../../statement/at";
import { secondsOf } from "./secondsOf";

test.each([8, 16])("a ladder of %i moments reads every bound once for all requested times", (count): void => {
  let reads = 0;
  const moments = Array.from({ length: count }, (_, index): IAutoMovieStagingInstant => ({
    type: "instant", id: String(index),
    get bounds() {
      ++reads;
      const prior = at(index === 0 ? "begin" : String(index - 1));
      return [{ after: prior, least: 0.125 }, { after: prior, least: 0.25 }];
    },
  }));
  const clock = secondsOf({ type: "group", id: "ladder", statements: [{ type: "instant", id: "begin" }, ...moments] });
  for (const [index, moment] of moments.entries())
    assert.equal(clock(moment.id), (index + 1) / 4);
  assert.equal(clock(at(String(count - 1), 1)), count / 4 + 1);
  assert.equal(reads, count);
});

test("a pass reads its own phase and reuses its bound across different reference offsets", (): void => {
  let reads = 0;
  const clock = secondsOf({
    type: "group", id: "act", statements: [
      { type: "instant", id: "begin" },
      {
        type: "cycle", id: "cycle", from: at("begin"),
        period: { least: 2, most: 2 }, until: { type: "passes", count: 2 },
        members: [{ phase: 0.25, statements: [{
          type: "instant", id: "mark",
          get bounds() {
            ++reads;
            return [{ after: { type: "edge" as const, statement: "cycle", side: "begin" as const }, least: 0.25 }];
          },
        }] }],
      },
    ],
  });
  assert.equal(clock({ ...at("mark"), pass: 1 }), 2.75);
  assert.equal(clock({ ...at("mark"), pass: 0 }), 0.75);
  assert.equal(clock({ ...at("mark", 1), pass: 1 }), 3.75);
  assert.equal(reads, 2);
});

test("a shared instant resolves in each enclosing group and each independent clock", (): void => {
  const shared = after("done", at("ready"), 0.25);
  const group = (id: string, delay: number): IAutoMovieStagingGroup => ({
    type: "group", id, statements: [after("ready", at("begin"), delay), shared],
  });
  const clock = (delay: number) => secondsOf({
    type: "group", id: "outer",
    statements: [{ type: "instant", id: "begin" }, group("left", delay), group("right", 2)],
  });
  const first = clock(1);
  assert.equal(first("left/done"), 1.25);
  assert.equal(first("right/done"), 2.25);
  assert.equal(clock(3)("left/done"), 3.25);
  assert.equal(first("left/done"), 1.25);
});
