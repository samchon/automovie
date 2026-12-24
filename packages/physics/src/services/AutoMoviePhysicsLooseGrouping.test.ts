import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseGrouping } from "./AutoMoviePhysicsLooseGrouping";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

describe("Loose things that belong to one request", (): void => {
  type IProps = AutoMoviePhysicsLooseGrouping.IProps;
  const during = { start: 0, end: 4 };
  function cord(body: number, reach: number = 1): AutoMoviePhysicsLooseGrouping.IMember {
    return { part: { body, link: null, loose: 0 }, during, reach };
  }
  /** A box of half a metre to each side around a place on the x axis in each second. */
  function boxes(...places: readonly number[]): AutoMoviePhysicsLooseGrouping.IBoxes {
    return { times: Float64Array.from({ length: places.length + 1 }, (_, k) => (4 * k) / places.length), boxes: Float64Array.from(places.flatMap((x) => [x - 0.5, -0.5, -0.5, x + 0.5, 0.5, 0.5])) };
  }
  function leader(body: number, ...places: readonly number[]): AutoMoviePhysicsLooseGrouping.ILeader {
    return { part: { body, link: 0, loose: null }, boxes: boxes(...places) };
  }
  function hangs(member: number, on: number, ...places: readonly number[]): AutoMoviePhysicsLooseGrouping.IJoin {
    return { member, to: { type: "leader", leader: on, place: boxes(...places) }, during };
  }
  function passes(a: number, b: number, change: Partial<AutoMoviePhysicsLooseSimulation.IContact> = {}): AutoMoviePhysicsLooseSimulation.IContact {
    return { statement: 1, a: [{ body: a, link: null, loose: null }], b: [{ body: b, link: null, loose: null }], during, response: "passes", resists: null, breaks: null, ...change };
  }
  function ask(props: Partial<IProps>): readonly (readonly [readonly number[], readonly number[]])[] {
    const read = AutoMoviePhysicsLooseGrouping.group({ members: [], leaders: [], joins: [], contacts: [], ...props });
    assert.ok(read.success);
    return read.value.map(({ members, leaders }) => [members, leaders]);
  }

  test("two held parts belong together only where both can be at one second", (): void => {
    const members = [cord(0), cord(1)];
    const leaders = [leader(0, 0, 0), leader(1, 9, 9)];
    assert.deepEqual(ask({ members, leaders, joins: [hangs(0, 0, 0, 0), hangs(1, 1, 9, 9)] }), [[[0], [0]], [[1], [1]]]);
    // Each reaches one metre beyond its box of one metre, so both meet from three metres on.
    assert.deepEqual(ask({ members, leaders: [leader(0, 0, 0), leader(1, 9, 3)], joins: [hangs(0, 0, 0, 0), hangs(1, 1, 9, 3)] }), [[[0, 1], [0, 1]]]);
    // Both go through one place, one after the other.
    assert.deepEqual(ask({ members, leaders: [leader(0, 0, 9), leader(1, 9, 0)], joins: [hangs(0, 0, 0, 9), hangs(1, 1, 9, 0)] }), [[[0], [0]], [[1], [1]]]);
  });

  test("what hangs on another member reaches as far as both are long", (): void => {
    const members = [cord(0), cord(0, 7), cord(1)];
    const leaders = [leader(0, 0), leader(1, 9)];
    const joins: IProps["joins"] = [hangs(0, 0, 0), { member: 1, to: { type: "member", member: 0 }, during }, hangs(2, 1, 9)];
    assert.deepEqual(ask({ members: members.map((one, k) => (k === 1 ? cord(0, 1) : one)), leaders, joins }), [[[0, 1], [0]], [[2], [1]]]);
    assert.deepEqual(ask({ members, leaders, joins }), [[[0, 1, 2], [0, 1]]]);
  });

  test("what is let go can get anywhere, unless it passes", (): void => {
    const members = [cord(0), cord(1), cord(2)];
    const leaders = [leader(0, 0), leader(1, 90)];
    const joins = [hangs(0, 0, 0), hangs(1, 1, 90), { ...hangs(2, 0, 0), during: { start: 0, end: 1 } }];
    assert.deepEqual(ask({ members, leaders, joins }), [[[0, 1, 2], [0, 1]]]);
    assert.deepEqual(ask({ members, leaders, joins, contacts: [passes(2, 0), passes(2, 1)] }), [[[0], [0]], [[1], [1]], [[2], [0]]]);
    // It counts only as long as it is stated, only without a force, and only when nothing behind it says otherwise.
    for (const change of [{ during: { start: 0, end: 3 } }, { resists: 2 }])
      assert.equal(ask({ members, leaders, joins, contacts: [passes(2, 0, change), passes(2, 1)] }).length, 2);
    assert.equal(ask({ members, leaders, joins, contacts: [passes(2, 0), passes(2, 1), passes(2, 1, { response: "sticks", b: [{ body: 1, link: null, loose: 0 }] })] }).length, 2);
  });

  test("a hold on nothing is told and left out", (): void => {
    const read = AutoMoviePhysicsLooseGrouping.group({ members: [cord(0)], leaders: [], joins: [hangs(0, 3, 0)], contacts: [] });
    assert.ok(!read.success);
    assert.deepEqual([read.errors[0].kind, read.value], ["reference", [{ members: [0], leaders: [] }]]);
  });
});
