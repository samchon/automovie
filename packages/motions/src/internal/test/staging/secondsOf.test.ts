import type { IAutoMovieStagingGroup, IAutoMovieStagingInstant } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { after } from "../../statement/after";
import { at } from "../../statement/at";
import { numberOf } from "./numberOf";
import { secondsOf } from "./secondsOf";

test("Format authored number failures only when the staging assertion rejects the input", () => {
  const count = 8;
  let reads = 0, formats = 0;
  const period = {
    type: "sum" as const,
    terms: Array.from({ length: count }, (_, i) => ({
      get value() { ++reads; return i + 1; },
      factor: 0.5,
    })),
    by: [{ terms: [{ value: { type: "least" as const, terms: [{ value: 2 }, { value: 3 }] as const } }] }],
    toJSON() { ++formats; return this.terms; },
  };
  const total = count * (count + 1) / 2;
  assert.equal(numberOf(3), 3);
  assert.equal(numberOf(period), total);
  const direct = [reads, formats];
  reads = formats = 0;
  const clock = secondsOf({
    type: "group", id: "walk", statements: [
      { type: "instant", id: "begin" },
      {
        type: "cycle", id: "step", from: at("begin"), period: { least: period, most: period },
        until: { type: "passes", count: 2 }, members: [{
          phase: 0.25, statements: [after("plant", { type: "edge", statement: "step", side: "begin" }, 0.125)],
        }],
      },
    ],
  });
  assert.equal(reads, 0);
  for (const pass of [1, 0, 1, 0])
    assert.equal(clock({ ...at("plant"), pass }), (pass + 0.25) * total + 0.125);
  assert.throws(() => numberOf({ bad: true }), { name: "AssertionError", message: '{"bad":true} is no authored number' });
  assert.throws(() => numberOf({ ...period, wrap: 360 }), { name: "AssertionError", message: /a heading is not read/ });
  assert.deepEqual([direct, [reads, formats]], [[count, 0], [2 * count, 0]]);
});

test("a ladder of moments reads every bound once for all requested times", (): void => {
  const count = 8;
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

test("a cycle of a midpoint and a following beat settles in either query order and both step lengths", (): void => {
  for (const [step, load, out, back] of [[0.4, 0.6, 0.8, 1], [0.8, 0.6, 1, 1.4]] as const) {
    const group = (): IAutoMovieStagingGroup => ({
      type: "group", id: "kneel", statements: [
        { type: "instant", id: "begin" },
        after("load", at("begin"), load),
        {
          type: "instant", id: "out",
          bounds: [{ after: { type: "between", from: at("load"), to: at("back"), share: 0.5 }, least: 0 }],
        },
        {
          type: "instant", id: "back",
          bounds: [
            { after: at("load"), least: 0, prefers: step },
            { after: at("out"), least: 0 },
          ],
        },
      ],
    });
    for (const order of [["out", "back", "load"], ["back", "out", "load"], ["load", "out", "back"]] as const) {
      const clock = secondsOf(group());
      const values = { load, out, back } as const;
      for (const name of order) assert.equal(clock(name), values[name], `${name} in order ${order.join(",")} at step ${step}`);
      assert.equal(clock("out"), out);
      assert.equal(clock("back"), back);
    }
  }
});

test("an inconsistent cycle of bounds fails explicitly", (): void => {
  const clock = secondsOf({
    type: "group", id: "loop", statements: [
      { type: "instant", id: "begin" },
      { type: "instant", id: "a", bounds: [{ after: at("b"), least: 1 }] },
      { type: "instant", id: "b", bounds: [{ after: at("a"), least: 1 }] },
    ],
  });
  assert.throws(() => clock("a"), /did not settle|no finite bound/);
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
