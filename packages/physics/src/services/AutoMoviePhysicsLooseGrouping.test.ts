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

  test("regroups after moving a holder and restores the original groups in either join order", () => {
    const place = boxes(9);
    const request = {
      members: [cord(0), cord(1)],
      leaders: [leader(0, 0), { ...leader(1, 9), boxes: place }],
      joins: [hangs(0, 0, 0), { member: 1, to: { type: "leader" as const, leader: 1, place }, during }],
      contacts: [],
    };
    const first = AutoMoviePhysicsLooseGrouping.group(request);
    for (const x of [2, 9]) {
      place.boxes.set(boxes(x).boxes);
      request.joins.reverse();
      const groups = AutoMoviePhysicsLooseGrouping.group(request);
      assert.deepEqual(groups, AutoMoviePhysicsLooseGrouping.group({
        members: [cord(0), cord(1)], leaders: [leader(0, 0), leader(1, x)],
        joins: [hangs(0, 0, 0), hangs(1, 1, x)], contacts: [],
      }));
      assert.ok(groups.success);
      assert.equal(groups.value.length, x === 2 ? 1 : 2);
      if (x === 9) assert.deepEqual(groups, first);
    }
  });

  test("an empty leader cannot meet a free member but still holds its own group", () => {
    const nowhere = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const empty = {
      ...leader(2, 0),
      boxes: { times: Float64Array.of(0, 4), boxes: Float64Array.from(nowhere) },
    };
    const members = [cord(0), cord(1)];
    const leaders = [empty, leader(3, 0), leader(4, 40)];
    assert.deepEqual(ask({ members, leaders }), [[[0, 1], [1, 2]]]);
    // A direct hold and its transitive member join survive collision pruning.
    assert.deepEqual(ask({ members, leaders, joins: [
      hangs(0, 0, 0),
      { member: 1, to: { type: "member", member: 0 }, during },
    ] }), [[[0, 1], [0, 1]]]);
    assert.deepEqual(ask({ members, leaders, together: [[0, 1]], contacts: [passes(0, 1)] }),
      [[[0, 1], [1, 2]]]);
    for (const n of [8, 16]) {
      let reads = 0;
      const absent = Array.from({ length: n }, (_, body) => ({
        ...empty, part: { ...empty.part, body: body + 1 },
      }));
      const contacts = absent.map(({ part }) => ({
        ...passes(0, part.body), get during() { ++reads; return during; },
      }));
      assert.deepEqual(ask({ members: [cord(0)], leaders: absent, contacts }), [[[0], []]]);
      assert.equal(reads, 0);
    }
  });

  test("empty, uncovered and occupied stretches stay distinct at knots and after edits", () => {
    const nowhere = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    const anywhere = nowhere.map((x) => -x);
    const occupied = boxes(5).boxes;
    const times = Float64Array.of(1, 2, 3);
    const data = Float64Array.from([...nowhere, ...occupied]);
    const other = { ...leader(1, 0), boxes: { times, boxes: data } };
    const check = (start: number, end: number, expected: boolean): void => {
      const members = [{ ...cord(0), during: { start, end } }];
      assert.deepEqual(ask({ members, leaders: [other] }), [[[0], expected ? [0] : []]]);
    };
    check(0, 1, true);
    check(1, 1, false);
    check(1, 2, false);
    check(2, 2, true);
    check(1, 3, true);
    check(3, 4, true);
    const unknown = { ...other, boxes: { times: Float64Array.of(2), boxes: new Float64Array(0) } };
    assert.deepEqual(ask({ members: [cord(0)], leaders: [unknown] }), [[[0], [0]]]);
    assert.deepEqual(ask({
      members: [{ ...cord(0), during: { start: 2, end: 2 } }], leaders: [unknown],
    }), [[[0], [0]]]);
    data.set(anywhere);
    check(1, 2, true);
    data.set(nowhere);
    check(1, 2, false);
    // An unbounded moving member can meet a finite leader but cannot
    // meet one while it has no solids, even amid other occupied spans.
    const joins: IProps["joins"] = [{
      member: 0, during, to: { type: "leader", leader: 0,
        place: { times: Float64Array.of(0, 4), boxes: Float64Array.from(anywhere) } },
    }];
    const held = (start: number, end: number) => ask({
      members: [{ ...cord(0), during: { start, end } }],
      leaders: [leader(0, 0), other], joins,
    });
    assert.deepEqual(held(1, 2), [[[0], [0]]]);
    assert.deepEqual(held(2, 3), [[[0], [0, 1]]]);
    // The exact midpoint of these adjacent knots rounds up to the next box.
    times[0] = 1 + Number.EPSILON;
    times[1] = 1 + 2 * Number.EPSILON;
    check(times[0]!, times[1]!, false);
    check(times[1]!, times[1]!, true);
  });

  test.each([8, 16])("the room sweep skips separated pairs along every axis for %i members", (n) => {
    for (const axis of [0, 1, 2]) {
      let starts = 0;
      const members = Array.from({ length: n }, (_, body) => ({
        ...cord(body, 0), during: { get start() { ++starts; return 0; }, end: 4 },
      }));
      const leaders = members.map((_, i) => {
        const place = boxes(0);
        place.boxes[axis] = 4 * i;
        place.boxes[axis + 3] = 4 * i + 1;
        return { ...leader(i, 0), boxes: place };
      });
      const joins = leaders.map(({ boxes: place }, i) => ({
        member: i, during, to: { type: "leader" as const, leader: i, place },
      }));
      const expected = members.map((_, i) => [[i], [i]]);
      assert.deepEqual(ask({ members, leaders, joins }), expected);
      // A lasting hold and the two sweep endpoints read each start.
      // A pair reaching the shared-interval test reads both starts again.
      assert.ok(starts <= 3 * n);
      for (const { boxes: place } of leaders) {
        place.boxes[axis] = 0;
        place.boxes[axis + 3] = 1;
      }
      starts = 0;
      const all = members.map((_, i) => i);
      assert.deepEqual(ask({ members, leaders, joins }), [[all, all]]);
      assert.ok(starts >= n * (n - 1));
    }
  });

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

  test("intersects equal-reach holds regardless of join order and scales across axes and units", (): void => {
    // Member 0 (reach 1) is held by leader 0 at x=0 ([-0.5,0.5] -> expanded [-1.5,1.5])
    // and leader 1 at x=1.5 ([1.0,2.0] -> expanded [0.0,3.0]).
    // Their intersection is [0.0, 1.5], so member 1 (reach 0.2) at x=-1.4 (expanded [-2.1,-0.7])
    // CANNOT meet member 0 in EITHER join order!
    const members = [cord(0, 1), cord(1, 0.2)];
    const leaders = [leader(0, 0), leader(1, 1.5), leader(2, -1.4)];
    const joinA = hangs(0, 0, 0);
    const joinB = hangs(0, 1, 1.5);
    const joinC = hangs(1, 2, -1.4);
    const forward = ask({ members, leaders, joins: [joinA, joinB, joinC] });
    const reversed = ask({ members, leaders, joins: [joinB, joinA, joinC] });
    assert.deepEqual(forward, reversed);
    assert.deepEqual(forward, [[[0], [0, 1]], [[1], [2]]]);

    // Rescale length by sL=3.5 and time by sT=2.0 along Y and Z axes.
    const sL: number = 3.5;
    const sT: number = 2.0;
    const scaledDuring = { start: 0, end: 4 * sT };
    const box3 = (x: number, y: number, z: number): AutoMoviePhysicsLooseGrouping.IBoxes => ({
      times: Float64Array.of(0, 4 * sT),
      boxes: Float64Array.of(
        (x - 0.5) * sL, (y - 0.5) * sL, (z - 0.5) * sL,
        (x + 0.5) * sL, (y + 0.5) * sL, (z + 0.5) * sL,
      ),
    });
    const yzMembers: AutoMoviePhysicsLooseGrouping.IMember[] = [
      { part: { body: 0, link: null, loose: 0 }, during: scaledDuring, reach: 1 * sL },
      { part: { body: 1, link: null, loose: 0 }, during: scaledDuring, reach: 0.2 * sL },
    ];
    const yzLeaders: AutoMoviePhysicsLooseGrouping.ILeader[] = [
      { part: { body: 0, link: 0, loose: null }, boxes: box3(0, 0, 0) },
      { part: { body: 1, link: 0, loose: null }, boxes: box3(0, 1.5, 0) },
      { part: { body: 2, link: 0, loose: null }, boxes: box3(0, -1.4, 0) },
    ];
    const yzJoinsA: AutoMoviePhysicsLooseGrouping.IJoin[] = [
      { member: 0, to: { type: "leader", leader: 0, place: box3(0, 0, 0) }, during: scaledDuring },
      { member: 0, to: { type: "leader", leader: 1, place: box3(0, 1.5, 0) }, during: scaledDuring },
      { member: 1, to: { type: "leader", leader: 2, place: box3(0, -1.4, 0) }, during: scaledDuring },
    ];
    const yzJoinsB: AutoMoviePhysicsLooseGrouping.IJoin[] = [yzJoinsA[1]!, yzJoinsA[0]!, yzJoinsA[2]!];
    assert.deepEqual(
      ask({ members: yzMembers, leaders: yzLeaders, joins: yzJoinsA }),
      ask({ members: yzMembers, leaders: yzLeaders, joins: yzJoinsB }),
    );
    assert.deepEqual(
      ask({ members: yzMembers, leaders: yzLeaders, joins: yzJoinsA }),
      [[[0], [0, 1]], [[1], [2]]],
    );
  });

  test("three holds that do not all meet leave the same room in each order", (): void => {
    // Member 0 reaches from -1.5 to 1.5, from 0.5 to 3.5 and from 2.5 to 5.5. The middle one meets both others,
    // and no place is in all three, so it can be anywhere from -1.5 to 5.5, where member 1 is.
    const holds = [hangs(0, 0, 0), hangs(0, 1, 2), hangs(0, 2, 4)];
    const other = hangs(1, 3, 0);
    const leaders = [leader(0, 0), leader(1, 2), leader(2, 4), leader(3, 0)];
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]])
      assert.deepEqual(ask({ members: [cord(0), cord(1)], leaders, joins: [...order.map((k) => holds[k]!), other] }), [[[0, 1], [0, 1, 2, 3]]]);
  });

  test("what has no reach of its own shares the room of all that hold it", (): void => {
    // Members 0 and 1 are at 0 and at 1.5, each within a metre. Member 2 is a point on both, so it lies
    // from 0 to 1.5 and never reaches member 3 at -1.4, which member 0 alone would.
    const members = [cord(0), cord(1), cord(2, 0), cord(3, 0.2)];
    const leaders = [leader(0, 0), leader(1, 1.5), leader(3, -1.4)];
    const on = (member: number): IProps["joins"][number] => ({ member: 2, to: { type: "member", member }, during });
    const contacts = [passes(0, 3), passes(0, 1), passes(1, 3)];
    for (const joins of [[on(0), on(1)], [on(1), on(0)]])
      assert.deepEqual(ask({ members, leaders, joins: [hangs(0, 0, 0), hangs(1, 1, 1.5), hangs(3, 2, -1.4), ...joins], contacts }).map(([own]) => own), [[0, 1, 2], [3]]);
  });

  test("rejects spatially disjoint members and leaders via union envelopes before scanning knot boxes (W52)", (): void => {
    const count: number = 12;
    const knotCount: number = 20;
    let timeReads: number = 0;
    const makeCountedBoxes = (x: number): AutoMoviePhysicsLooseGrouping.IBoxes => {
      const rawTimes = Float64Array.from({ length: knotCount + 1 }, (_, k) => (4 * k) / knotCount);
      const times = new Proxy(rawTimes, {
        get: (target, prop) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++timeReads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      const rawBoxes = Float64Array.from(
        Array.from({ length: knotCount }, () => [x - 0.5, -0.5, -0.5, x + 0.5, 0.5, 0.5]).flat(),
      );
      return { times, boxes: rawBoxes };
    };
    const members = Array.from({ length: count }, (_, i) => cord(i, 1));
    const leaders = Array.from({ length: count }, (_, i): AutoMoviePhysicsLooseGrouping.ILeader => ({
      part: { body: i, link: 0, loose: null },
      boxes: makeCountedBoxes(20 * i),
    }));
    const joins = Array.from({ length: count }, (_, i): AutoMoviePhysicsLooseGrouping.IJoin => ({
      member: i,
      to: { type: "leader", leader: i, place: makeCountedBoxes(20 * i) },
      during,
    }));
    const grouped = ask({ members, leaders, joins });
    assert.equal(grouped.length, count);
    // Without union-envelope pruning, O(M^2) pairs scan all 21 knots each (> 4,000 reads).
    // With union envelopes, disjoint pairs never enter canMeet; only envelope endpoints are read.
    assert.ok(timeReads < count * 80, `expected timeReads < ${count * 80}, got ${timeReads}`);

    // Positive control: bringing members 0 and 1 within reach merges them into one group.
    const nearJoins = [...joins];
    nearJoins[1] = {
      member: 1,
      to: { type: "leader", leader: 1, place: makeCountedBoxes(1.5) },
      during,
    };
    const nearLeaders = [...leaders];
    nearLeaders[1] = {
      part: { body: 1, link: 0, loose: null },
      boxes: makeCountedBoxes(1.5),
    };
    const merged = ask({ members, leaders: nearLeaders, joins: nearJoins });
    assert.equal(merged.length, count - 1);
    assert.deepEqual(merged[0], [[0, 1], [0, 1]]);
  });

  test("#8328: streamed canMeet exits early without scanning remaining knots and indexes member holds and contacts linearly", (): void => {
    for (const n of [16, 32]) {
      let timeReads: number = 0;
      const makeStreamedBoxes = (firstX: number, laterX: number): AutoMoviePhysicsLooseGrouping.IBoxes => {
        const rawTimes = Float64Array.from({ length: n + 1 }, (_, k) => (4 * k) / n);
        const times = new Proxy(rawTimes, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++timeReads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        });
        const rawBoxes = Float64Array.from(
          Array.from({ length: n }, (_, k) => {
            const x = k === 0 ? firstX : laterX;
            return [x - 0.5, -0.5, -0.5, x + 0.5, 0.5, 0.5];
          }).flat(),
        );
        return { times, boxes: rawBoxes };
      };
      // Two overlapping members meet in the very first span k=0: streamed canMeet returns on span 0
      // without walking the remaining n-1 knots (old Set+sort read all 2*(n+1) knots unconditionally).
      const b0 = makeStreamedBoxes(0, 100);
      const b1 = makeStreamedBoxes(0.2, 200);
      const early = ask({
        members: [cord(0, 0.1), cord(1, 0.1)],
        leaders: [
          { part: { body: 0, link: 0, loose: null }, boxes: b0 },
          { part: { body: 1, link: 0, loose: null }, boxes: b1 },
        ],
        joins: [
          { member: 0, to: { type: "leader", leader: 0, place: b0 }, during },
          { member: 1, to: { type: "leader", leader: 1, place: b1 }, during },
        ],
      });
      assert.deepEqual(early, [[[0, 1], [0, 1]]]);
      // Streamed early-exit reads only endpoints (envelope) + first-span cursor instead of O(n) sort.
      assert.ok(timeReads <= 40, `expected early-exit timeReads <= 40 at n=${n}, got ${timeReads}`);

      // Chain of n member holds with unrelated contacts: indexed holds and contacts stay accurate.
      const chainMembers = Array.from({ length: n }, (_, i) => cord(i, 0.1));
      const chainLeaders = [leader(0, 0), leader(n, 50)];
      const chainJoins: IProps["joins"] = [
        hangs(0, 0, 0),
        ...Array.from({ length: n - 1 }, (_, i): AutoMoviePhysicsLooseGrouping.IJoin => ({
          member: i + 1,
          to: { type: "member", member: i },
          during,
        })),
      ];
      let unrelatedContactReads: number = 0;
      const unrelatedContacts = Array.from({ length: n }, (_, i): AutoMoviePhysicsLooseSimulation.IContact => ({
        statement: i + 1,
        a: [{ body: 1000 + i, link: null, loose: null }],
        b: [{ body: 2000 + i, link: null, loose: null }],
        get during() {
          ++unrelatedContactReads;
          return during;
        },
        response: "passes",
        resists: null,
        breaks: null,
      }));
      const grouped = ask({
        members: chainMembers,
        leaders: chainLeaders,
        joins: chainJoins,
        contacts: unrelatedContacts,
      });
      assert.equal(grouped.length, 1);
      assert.equal(grouped[0]![0].length, n);
      assert.deepEqual(grouped[0]![1], [0]);
      assert.equal(unrelatedContactReads, 0);
    }
  });
});
