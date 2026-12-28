import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactShare } from "./IImpactShare";
import type { IImpactSystem } from "./IImpactSystem";
import { composeImpactSystem } from "./composeImpactSystem";
import { dropJoin } from "./dropJoin";
import { findJoinConflicts, firstJoinConflict, projectJoins } from "./projectJoins";
import { readImpactAfter } from "./readImpactAfter";
import { resolveImpact } from "./resolveImpact";

describe("composeImpactSystem", (): void => {
  test("computes symmetric responsive off-diagonals once and matches full dot products", (): void => {
    const rowCount: number = 12;
    const dim: number = 6;
    let movedReads: number = 0;
    const rows: readonly (readonly IImpactShare[])[] = Array.from({ length: rowCount }, (_, i) => {
      const rawRead: Float64Array = Float64Array.from({ length: dim }, (_, k) => (i + 1) * 0.1 + k * 0.05);
      // Diagonal M^{-1} = 0.5 I so moved = 0.5 * read.
      const rawMoved: Float64Array = Float64Array.from(rawRead, (v) => 0.5 * v);
      const moved: Float64Array = new Proxy(rawMoved, {
        get: (target, prop, _receiver) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++movedReads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      return [{ body: 0, read: rawRead, moved, speed: i * 0.25 }];
    });
    const sys = composeImpactSystem(rows);
    for (let l: number = 0; l < rowCount; ++l)
      for (let k: number = 0; k < rowCount; ++k) {
        let expected: number = 0;
        for (let d: number = 0; d < dim; ++d)
          expected += rows[l]![0]!.read[d]! * (0.5 * rows[k]![0]!.read[d]!);
        assert.ok(Math.abs(sys.inverse[l * rowCount + k]! - expected) < 1e-12);
      }
    // Full N^2 loop reads `moved` N^2 * dim = 144 * 6 = 864 times; symmetric upper-triangle reads N*(N+1)/2 * dim = 468.
    const upperReads: number = ((rowCount * (rowCount + 1)) / 2) * dim;
    assert.equal(movedReads, upperReads, `expected ${upperReads} moved reads, got ${movedReads}`);
  });

  test("resolves redundant conflicting joins in O(1) without recomputing the free-row Schur complement", (): void => {
    // 18 free rows + 6 conflicting held rows on the same body/direction:
    // rows 1..5 are linearly dependent on held row 0 with conflicting wanted speeds.
    const free: number = 18;
    const held: number = 6;
    const size: number = free + held;
    const rawInverse: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < free; ++i) rawInverse[i * size + i] = 1;
    // All 6 held rows share unit coupling to themselves and to free row 0.
    for (let r: number = 0; r < held; ++r) {
      rawInverse[(free + r) * size + 0] = 0.5;
      rawInverse[0 * size + (free + r)] = 0.5;
      for (let c: number = 0; c < held; ++c)
        rawInverse[(free + r) * size + (free + c)] = 1;
    }
    let inverseReads: number = 0;
    const inverse: Float64Array = new Proxy(rawInverse, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++inverseReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const local: (readonly IImpactShare[])[] = Array.from({ length: size }, () => []);
    const whole: IImpactSystem = {
      rows: local,
      inverse,
      speeds: new Float64Array(size),
      scales: new Float64Array(size).fill(1),
    };
    const wanted: Float64Array = Float64Array.of(1, 2, 3, 4, 5, 6);

    const state = findJoinConflicts(whole, free, wanted);
    let droppedCount: number = 0;
    while (state.conflict !== null) {
      const { row, by } = state.conflict;
      const dropped: number = Math.max(row, by);
      dropJoin(local, whole, wanted, dropped);
      ++droppedCount;
      assert.equal(dropped, row);
      assert.equal(state.pivoted[dropped], 0);
      const at: number = state.spare.findIndex((entry) => entry.row === dropped);
      if (at >= 0) state.spare.splice(at, 1);
      state.conflict = firstJoinConflict(state.spare, whole.scales, free, wanted);
    }
    const finalProj = projectJoins(whole, free, wanted);
    assert.equal(droppedCount, 5);
    assert.equal(finalProj.conflict, null);
    assert.ok(Math.abs(finalProj.given[0]! - 1) < 1e-12);
    // 1 held-only elimination (36 reads) + 1 final projection (held*(free+held) + free*(free+held) = 144 + 432 = 576) <= 700,
    // whereas calling projectJoins 6 times reads > 3,400 entries.
    assert.ok(inverseReads <= 700, `expected <= 700 inverse reads, got ${inverseReads}`);

    // End-to-end positive control through resolveImpact: first join holds, conflicting later joins are reported & dropped.
    const body: AutoMoviePhysicsImpact.IBody = {
      body: 0,
      root: "answers",
      links: [{
        origin: { x: 0, y: 0, z: 0 },
        mass: 2,
        centre: { x: 0, y: 0, z: 0 },
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      }],
      freedoms: [],
    };
    const joins: AutoMoviePhysicsImpact.IJoin[] = [1, 2, 3, 4].map((v, idx) => ({
      statement: idx + 1,
      a: { body: -1, link: 0, answers: false },
      b: { body: 0, link: 0, answers: true },
      point: { x: 0, y: 0, z: 0 },
      rows: Float64Array.of(0, 0, 0, 1, 0, 0),
      speeds: Float64Array.of(v),
    }));
    const res = resolveImpact({ bodies: [body], touches: [], joins, pushes: [] });
    assert.equal(res.success, false);
    assert.equal(res.errors.length, 3);
    assert.ok(Math.abs(res.value.bodies[0]!.linear.x - 1) < 1e-12);

    // W42: untouched body with no freedoms returns directly without reading secondary links.
    let secondaryRead: boolean = false;
    const untouchedLinks = [
      body.links[0]!,
      {
        get origin() {
          secondaryRead = true;
          return { x: 0, y: 0, z: 0 };
        },
        mass: 1,
        centre: { x: 0, y: 0, z: 0 },
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      },
    ];
    const after = readImpactAfter(
      { ...body, links: untouchedLinks },
      null,
      { x: 0, y: 0, z: 0 },
    );
    assert.equal(secondaryRead, false);
    assert.equal(after.rates.length, 0);
    assert.deepEqual(after.linear, body.links[0]!.linear);
  });
});
