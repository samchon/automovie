import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

describe("proveClearance invalid-bound/read safety, overflow-safe bounds, and linear cost guards", (): void => {
  const ball = { centre: { x: 0, y: 0, z: 0 }, radius: 0 } as const;

  function makeBodies(linkCount: number): AutoMoviePhysicsClearanceProof.IProps["bodies"] {
    return {
      links: Array.from({ length: linkCount }, (_, i) => ({
        parent: -1,
        solids: [],
        axis: null,
        id: `L${i}`,
      })),
      faults: Array.from({ length: linkCount }, () => null),
    } as unknown as AutoMoviePhysicsClearanceProof.IProps["bodies"];
  }

  function stationaryPlaces(linkCount: number): Float64Array {
    const out = new Float64Array(7 * linkCount);
    for (let i: number = 0; i < linkCount; ++i) out[7 * i + 6] = 1;
    return out;
  }

  test("rejects negative slide bounds and +Infinity measured reads in both time and box, preserves valid neighbors, and keeps 1e308 finite", (): void => {
    // 4 independent links: (0,1) has link 0 slide bound = -1 (invalid); (2,3) has valid zero travel and distance +0.2.
    const bodies = makeBodies(4);
    const places = stationaryPlaces(4);
    const makePair = (a: number, b: number, dist: number): AutoMoviePhysicsClearanceProof.IMeasured => ({
      type: "measured",
      a,
      b,
      gap: 0,
      ballA: ball,
      ballB: ball,
      read: () => dist,
    });

    // 1. Negative slide bound on link 0 in 1D (proveOverTime) and 2D (proveOverBox):
    // pair 0 (distance -0.1) MUST NOT be clear (becomes untested), valid neighbor pair 1 MUST stay clear!
    for (const dims of [1, 2] as const) {
      const domain = Array.from({ length: dims }, () => ({ from: 0, to: 1 }));
      const resolution = Float64Array.from({ length: dims }, () => 0.1);
      const res = AutoMoviePhysicsClearanceProof.prove({
        bodies,
        pairs: [makePair(0, 1, -0.1), makePair(2, 3, 0.2)],
        domain,
        resolution,
        slack: 0.01,
        until: "whole",
        most: 64,
        place: (_at, out) => { out.set(places); },
        vary: (_from, _to, out) => {
          out.fill(0);
          out[0] = -1; // negative slide bound on link 0!
        },
      });
      assert.equal(res.success, true);
      assert.equal(res.value[0]!.type, "untested", `dims=${dims}: negative slide bound must yield untested`);
      assert.equal(res.value[1]!.type, "clear", `dims=${dims}: valid neighbor must stay clear`);
    }

    // 2. Measured +Infinity with zero travel must never be declared clear (becomes undecided in both time & box).
    for (const dims of [1, 2] as const) {
      const domain = Array.from({ length: dims }, () => ({ from: 0, to: 1 }));
      const resolution = Float64Array.from({ length: dims }, () => 0.1);
      const res = AutoMoviePhysicsClearanceProof.prove({
        bodies,
        pairs: [makePair(0, 1, Infinity), makePair(2, 3, 0.2)],
        domain,
        resolution,
        slack: 0.01,
        until: "whole",
        most: 64,
        place: (_at, out) => { out.set(places); },
        vary: (_from, _to, out) => { out.fill(0); },
      });
      assert.equal(res.value[0]!.type, "undecided", `dims=${dims}: +Infinity read must yield undecided`);
      assert.equal(res.value[1]!.type, "clear", `dims=${dims}: valid neighbor must stay clear`);
    }

    // 3. Allowed +Infinity travel -> untested; finite constant 1e308 -> clear with finite least <= 1e308 (not Infinity).
    const infTravel = AutoMoviePhysicsClearanceProof.prove({
      bodies,
      pairs: [makePair(0, 1, 0.5), makePair(2, 3, 1e308)],
      domain: [{ from: 0, to: 1 }],
      resolution: Float64Array.of(0.1),
      slack: 0.01,
      until: "whole",
      most: 64,
      place: (_at, out) => { out.set(places); },
      vary: (_from, _to, out) => {
        out.fill(0);
        out[0] = Infinity;
      },
    });
    assert.equal(infTravel.value[0]!.type, "untested");
    assert.equal(infTravel.value[1]!.type, "clear");
    assert.ok(Number.isFinite(infTravel.value[1]!.least) && infTravel.value[1]!.least <= 1e308, `least=${infTravel.value[1]!.least}`);

    // 4. Invalid closed loop (+Infinity read or negative slide bound on loop link) must yield undecided, never drop span.
    for (const dims of [1, 2] as const) {
      const domain = Array.from({ length: dims }, () => ({ from: 0, to: 1 }));
      const resolution = Float64Array.from({ length: dims }, () => 0.1);
      const res = AutoMoviePhysicsClearanceProof.prove({
        bodies,
        pairs: [makePair(2, 3, 0.2)],
        closed: [makePair(0, 1, Infinity)],
        domain,
        resolution,
        slack: 0.01,
        until: dims === 1 ? "first" : "whole",
        most: 64,
        place: (_at, out) => { out.set(places); },
        vary: (_from, _to, out) => { out.fill(0); },
      });
      assert.equal(res.value[0]!.type, "undecided", `dims=${dims}: invalid closed loop must yield undecided`);
    }
  });

  test("calls vary once per unique span, reads closed loops once per pose, reads coincident ends once, and scales linearly in pairs", (): void => {
    const bodies = makeBodies(4);
    const places = stationaryPlaces(4);
    let varyCalls: number = 0;
    let loopReads: number = 0;
    let pairReads: number = 0;
    let bendCalls: number = 0;

    // Coincident ends [0, 0]: 1 pair read, 0 vary calls, <= 1 loop read.
    const coinc = AutoMoviePhysicsClearanceProof.prove({
      bodies,
      pairs: [{
        type: "measured", a: 0, b: 1, gap: 0, ballA: ball, ballB: ball,
        read: () => { ++pairReads; return 0.5; },
      }],
      closed: [{
        type: "measured", a: 2, b: 3, gap: 0, ballA: ball, ballB: ball,
        read: () => { ++loopReads; return 0; },
      }],
      domain: [{ from: 0, to: 0 }],
      resolution: Float64Array.of(0.1),
      slack: 0.01,
      until: "first",
      most: 16,
      place: (_at, out) => { out.set(places); },
      vary: (_f, _t, out) => { ++varyCalls; out.fill(0); },
      bend: (_f, _t, out) => { ++bendCalls; out.fill(0); },
    });
    assert.equal(coinc.value[0]!.type, "clear");
    assert.equal(pairReads, 1, "coincident ends must read pair once");
    assert.equal(varyCalls, 0, "coincident ends must not call vary");
    assert.equal(loopReads, 1, "coincident ends must read closed loop once");

    // Non-degenerate root span [0, 1] with closed loop: root vary called ONCE, closed loop read ONCE per pose (2 poses total).
    varyCalls = 0;
    loopReads = 0;
    const spanRes = AutoMoviePhysicsClearanceProof.prove({
      bodies,
      pairs: [{ type: "measured", a: 0, b: 1, gap: 0, ballA: ball, ballB: ball, read: () => 0.5 }],
      closed: [{
        type: "measured", a: 2, b: 3, gap: 0, ballA: ball, ballB: ball,
        read: () => { ++loopReads; return 0; },
      }],
      domain: [{ from: 0, to: 1 }],
      resolution: Float64Array.of(0.1),
      slack: 0.01,
      until: "first",
      most: 16,
      place: (_at, out) => { out.set(places); },
      vary: (_f, _t, out) => { ++varyCalls; out.fill(0); },
      bend: (_f, _t, out) => { ++bendCalls; out.fill(0); },
    });
    assert.equal(spanRes.value[0]!.type, "clear");
    assert.equal(varyCalls, 1, "root span must call vary once");
    assert.equal(loopReads, 2, "closed loop must be read once per endpoint pose");
    assert.ok(bendCalls <= 1);

    // Linear scaling in pair count at n = 32, 64, 128 preserving original answer order.
    const visits: number[] = [];
    for (const n of [32, 64, 128]) {
      let reads: number = 0;
      let poses = 0;
      let variations = 0;
      const counts = new Uint32Array(n);
      const pairs: AutoMoviePhysicsClearanceProof.IMeasured[] = Array.from({ length: n }, (_, idx) => ({
        type: "measured",
        a: 0,
        b: 1,
        gap: 0,
        ballA: ball,
        ballB: ball,
        read: () => { ++reads; ++counts[idx]!; return 0.1 + idx * 0.01; },
      }));
      const res = AutoMoviePhysicsClearanceProof.prove({
        bodies,
        pairs,
        domain: [{ from: 0, to: 1 }],
        resolution: Float64Array.of(0.5),
        slack: 0.01,
        until: "whole",
        most: 16,
        place: (_at, out) => { ++poses; out.set(places); },
        vary: (_f, _t, out) => { ++variations; out.fill(0); },
      });
      assert.equal(res.value.length, n);
      assert.equal(poses, 2);
      assert.equal(variations, 1);
      assert.equal(reads, 2 * n);
      for (let i: number = 0; i < n; ++i) {
        assert.equal(counts[i], 2);
        assert.equal(res.value[i]!.pair, i);
        assert.equal(res.value[i]!.type, "clear");
      }
      visits.push(reads);
    }
    assert.equal(visits[1]!, 2 * visits[0]!);
    assert.equal(visits[2]!, 2 * visits[1]!);
  });

  test("a box that passes another one evenly without a turn is proven from both ends, however far it goes", (): void => {
    const box = (id: string): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null, solids: [{
        kind: "box", id, material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    });
    const { value: bodies } = AutoMoviePhysicsClearancePreparing.prepare({ links: [box("still"), box("passes")] });
    /** Let the second box pass 0.03 m over the first one, with half of its way on each side. */
    const pass = (half: number, acceleration: number, dip: number = 0) => {
      let placed: number = 0;
      const { value } = AutoMoviePhysicsClearanceProof.prove({
        bodies, pairs: [{ type: "apart", a: 0, b: 1, gap: 0.02 }],
        domain: [{ from: 0, to: 1 }], resolution: Float64Array.of(0.001), slack: 0.001, until: "whole", most: 1000,
        place: ([at], out) => {
          ++placed;
          out.set(stationaryPlaces(2));
          out[7] = (2 * at! - 1) * half;
          out[8] = 0.23 - 4 * dip * at! * (1 - at!);
        },
        vary: ([from], [to], out) => {
          out.fill(0);
          out[3] = (2 * half + 4 * dip) * (to! - from!);
        },
        bend: (_from, _to, out) => {
          out.fill(0);
          out.set([2 * half + 4 * dip, acceleration], 4);
        },
      });
      if (dip === 0) assert.equal(value[0]!.type, "clear");
      else assert.notEqual(value[0]!.type, "clear");
      return placed;
    };
    assert.deepEqual([1, 100].map((half) => pass(half, 0)), [2, 2]);
    // One that may leave its even way has to be looked at more often.
    assert.ok(pass(1, 1) > 3);
    assert.ok(pass(1, 1, 0.125) > 3);
  });
});
