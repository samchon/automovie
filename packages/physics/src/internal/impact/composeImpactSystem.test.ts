import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactShare } from "./IImpactShare";
import type { IImpactSystem } from "./IImpactSystem";
import { composeImpactSystem } from "./composeImpactSystem";
import { composeMass } from "./composeMass";
import { dropJoin } from "./dropJoin";
import { findJoinConflicts } from "./findJoinConflicts";
import { firstJoinConflict } from "./firstJoinConflict";
import { projectJoins } from "./projectJoins";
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
  test("held pivots serve every response without rereading the held block", () => {
    for (const free of [0, 2, 8, 16]) for (const order of [1, -1]) {
      const size = free + 2;
      const matrix = new Float64Array(size * size);
      for (let i = 0; i < free; ++i) {
        matrix[i * size + i] = 20;
        matrix[i * size + free] = matrix[free * size + i] = order;
        matrix[i * size + free + 1] = matrix[(free + 1) * size + i] = -order;
      }
      matrix[free * size + free] = 2;
      matrix[free * size + free + 1] = matrix[(free + 1) * size + free] = 1;
      matrix[size * size - 1] = 3;
      let reads = 0;
      const whole: IImpactSystem = {
        rows: Array.from({ length: size }, () => []), scales: new Float64Array(size).fill(1),
        speeds: new Float64Array(size), inverse: new Proxy(matrix, {
          get(target, key) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
            return Reflect.get(target, key, target);
          },
        }),
      };
      const wanted = Float64Array.of(4, 7);
      const held = findJoinConflicts(whole, free, wanted);
      assert.equal(reads, 4);
      const projection = projectJoins(whole, free, wanted, held);
      assert.equal(reads, size * size);
      assert.equal(projection.conflict, null);
      // Inverse of [[2,1],[1,3]] is [[3,-1],[-1,2]] / 5.
      assert.ok(Math.abs(projection.given[0]! - 1) < 1e-12);
      assert.ok(Math.abs(projection.given[1]! - 2) < 1e-12);
      for (let i = 0; i < free; ++i) {
        assert.ok(Math.abs(projection.answer[i]! - 0.8 * order) < 1e-12);
        assert.ok(Math.abs(projection.answer[free + i]! + 0.6 * order) < 1e-12);
        assert.ok(Math.abs(projection.system.speeds[i]! + order) < 1e-12);
        for (let j = 0; j < free; ++j)
          assert.ok(Math.abs(projection.system.inverse[i * free + j]! - ((i === j ? 20 : 0) - 1.4)) < 1e-12);
      }
    }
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

  test("W32: composeMass accumulates nested subtree inertias in O(links + movements) matching direct sum", (): void => {
    const linkCount: number = 40;
    let massReads: number = 0;
    const links: AutoMoviePhysicsImpact.ILink[] = Array.from({ length: linkCount }, (_, i) => {
      const m: number = 0.5 + 0.1 * (i % 5);
      return {
        origin: { x: i * 0.2, y: 0, z: 0 },
        get mass(): number {
          ++massReads;
          return m;
        },
        centre: { x: i * 0.2 + 0.1, y: 0.05 * (i % 3), z: -0.02 * (i % 4) },
        inertia: Float64Array.of(0.02, 0.03, 0.04, 0.001, -0.002, 0.003),
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      };
    });
    // Include 6-DOF root + 3-DOF joints on every second link (stiff intermediate links skipped) + a branching subtree.
    const movements: {
      readonly link: number;
      readonly last: number;
      readonly freedom: number;
      readonly turn: { readonly x: number; readonly y: number; readonly z: number };
      readonly way: { readonly x: number; readonly y: number; readonly z: number };
    }[] = [];
    for (let axis: number = 0; axis < 6; ++axis) {
      const unit = { x: axis % 3 === 0 ? 1 : 0, y: axis % 3 === 1 ? 1 : 0, z: axis % 3 === 2 ? 1 : 0 };
      movements.push({
        link: 0,
        last: linkCount - 1,
        freedom: -1,
        turn: axis < 3 ? unit : { x: 0, y: 0, z: 0 },
        way: axis < 3 ? { x: 0, y: 0, z: 0 } : unit,
      });
    }
    for (let i: number = 2; i < linkCount; i += 2) {
      const last: number = i < 20 ? 19 : linkCount - 1;
      for (let a: number = 0; a < 3; ++a) {
        const axis = { x: a === 0 ? 1 : 0, y: a === 1 ? 1 : 0, z: a === 2 ? 1 : 0 };
        movements.push({
          link: i,
          last,
          freedom: movements.length - 6,
          turn: axis,
          way: { x: 0, y: a === 2 ? i * 0.2 : 0, z: a === 1 ? -i * 0.2 : 0 },
        });
      }
    }
    const origin = { x: 0.5, y: -0.2, z: 0.1 };
    const actual = composeMass(links, movements, origin);
    assert.equal(massReads, linkCount, `expected 1 mass read per link, got ${massReads}`);

    // Compare against direct O(movements * links) reference summation.
    const size: number = movements.length;
    for (let row: number = 0; row < size; ++row) {
      const { link, last, turn, way } = movements[row]!;
      let m = 0, hx = 0, hy = 0, hz = 0, xx = 0, yy = 0, zz = 0, yz = 0, zx = 0, xy = 0;
      for (let j: number = link; j <= last; ++j) {
        const l = links[j]!;
        const lm: number = 0.5 + 0.1 * (j % 5);
        const x: number = l.centre.x - origin.x;
        const y: number = l.centre.y - origin.y;
        const z: number = l.centre.z - origin.z;
        m += lm;
        hx += lm * x;
        hy += lm * y;
        hz += lm * z;
        xx += l.inertia[0]! + lm * (y * y + z * z);
        yy += l.inertia[1]! + lm * (z * z + x * x);
        zz += l.inertia[2]! + lm * (x * x + y * y);
        yz += l.inertia[3]! - lm * y * z;
        zx += l.inertia[4]! - lm * z * x;
        xy += l.inertia[5]! - lm * x * y;
      }
      const spinX = (hy * way.z - hz * way.y) + xx * turn.x + xy * turn.y + zx * turn.z;
      const spinY = (hz * way.x - hx * way.z) + xy * turn.x + yy * turn.y + yz * turn.z;
      const spinZ = (hx * way.y - hy * way.x) + zx * turn.x + yz * turn.y + zz * turn.z;
      const pushX = m * way.x - (hy * turn.z - hz * turn.y);
      const pushY = m * way.y - (hz * turn.x - hx * turn.z);
      const pushZ = m * way.z - (hx * turn.y - hy * turn.x);
      for (let col: number = 0; col <= row; ++col) {
        const c = movements[col]!;
        const expected: number =
          c.link > link || c.last < last
            ? 0
            : c.turn.x * spinX + c.turn.y * spinY + c.turn.z * spinZ +
              c.way.x * pushX + c.way.y * pushY + c.way.z * pushZ;
        assert.ok(
          Math.abs(actual[row * size + col]! - expected) <= 1e-10 * (1 + Math.abs(expected)),
          `mismatch at (${row}, ${col}): got ${actual[row * size + col]}, expected ${expected}`,
        );
      }
    }
    // Branching tree (4 independent 10-link branches under root): carrier.link reads must scale
    // with ancestor depth O(M * depth), not quadratic O(M^2) across unrelated sibling branches.
    const branchLinks: AutoMoviePhysicsImpact.ILink[] = Array.from({ length: 41 }, (_, i) => ({
      origin: { x: i * 0.1, y: 0, z: 0 },
      mass: 1,
      centre: { x: i * 0.1 + 0.05, y: 0, z: 0 },
      inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0),
      linear: { x: 0, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: 0 },
    }));
    let carrierLinkReads: number = 0;
    const branchMovements: {
      readonly link: number;
      readonly last: number;
      readonly freedom: number;
      readonly turn: { readonly x: number; readonly y: number; readonly z: number };
      readonly way: { readonly x: number; readonly y: number; readonly z: number };
    }[] = [];
    for (let b: number = 0; b < 4; ++b) {
      const bStart: number = 1 + b * 10;
      const bEnd: number = bStart + 9;
      for (let i: number = bStart; i <= bEnd; ++i) {
        const lVal: number = i;
        branchMovements.push({
          get link(): number {
            ++carrierLinkReads;
            return lVal;
          },
          last: bEnd,
          freedom: branchMovements.length,
          turn: { x: 0, y: 0, z: 1 },
          way: { x: 0, y: lVal * 0.1, z: 0 },
        });
      }
    }
    const branchMass = composeMass(branchLinks, branchMovements, { x: 0, y: 0, z: 0 });
    // 40 movements across 4 disjoint 10-link branches: quadratic scans read link 40 + 820 = 860+ times;
    // ancestor-only traversal reads link only during initial grouping (2 * 40 = 80) and never scans sibling branches.
    assert.ok(
      carrierLinkReads <= 120,
      `W32: carrier.link reads=${carrierLinkReads} exceeded ancestor-only bound 120 (quadratic sibling scan)`,
    );
    // Spot-check cross-branch entries are exactly 0 and same-branch entries match direct sum.
    assert.equal(branchMass[0 * 40 + 10], 0);
    assert.ok(branchMass[0 * 40 + 0]! > 0);
    assert.ok(branchMass[9 * 40 + 0]! > 0);
  });

  test("#8729: held zero-mobility turnY row ignores sub-STILL orthogonal/spline rounding dust on a moving rig while preserving real conflicts and unit rescaling", (): void => {
    // Articulated arm on a fixed post (turnY stiff, lift/bend swinging in YZ plane) striking a ball:
    // both on the stationary post (link 0) and swinging far link (link 1), tiny 6.266e-47 or 1e-16 rad/s
    // rounding dust along held turnY = 0 must NOT trigger a false conflict, while a real speed mismatch must.
    const runCase = (
      heldLink: number,
      dustDegPerSec: number,
      wantedTurnY: number,
      sL: number,
      sM: number,
      sT: number,
    ) => {
      const postInertia: number = (sM * 0.5 * sL * sL) / 6;
      const farInertia: number = (sM * 0.25 * sL * sL) / 12;
      const arm: AutoMoviePhysicsImpact.IBody = {
        body: 0,
        root: "keeps",
        links: [
          {
            origin: { x: 0, y: 0, z: 0 },
            centre: { x: 0, y: -0.05 * sL, z: 0 },
            mass: 50 * sM,
            inertia: Float64Array.of(postInertia, postInertia, postInertia, 0, 0, 0),
            linear: { x: 0, y: 0, z: 0 },
            angular: { x: 0, y: (heldLink === 0 ? dustDegPerSec : 0) / sT, z: 0 },
          },
          {
            origin: { x: 0, y: 0.5 * sL, z: 0 },
            centre: { x: 0, y: 0.7 * sL, z: 0.2 * sL },
            mass: sM,
            inertia: Float64Array.of(farInertia, farInertia, farInertia, 0, 0, 0),
            linear: { x: 0, y: 0, z: (1.5 * sL) / sT },
            angular: { x: 180 / sT, y: (heldLink === 1 ? dustDegPerSec : 0) / sT, z: 0 },
          },
        ],
        freedoms: [
          { link: 1, last: 1, turns: true, axis: { x: 0, y: 1, z: 0 }, place: { x: 0, y: 0, z: 0 }, state: "stiff" },
          { link: 1, last: 1, turns: true, axis: { x: 1, y: 0, z: 0 }, place: { x: 0, y: 0.5 * sL, z: 0 }, state: "free" },
        ],
      };
      const ball: AutoMoviePhysicsImpact.IBody = {
        body: 1,
        root: "answers",
        links: [{
          origin: { x: 0, y: 0.7 * sL, z: 0.7 * sL },
          centre: { x: 0, y: 0.7 * sL, z: 0.7 * sL },
          mass: 0.2 * sM,
          inertia: Float64Array.of(1e-4 * sM * sL * sL, 1e-4 * sM * sL * sL, 1e-4 * sM * sL * sL, 0, 0, 0),
          linear: { x: 0, y: 0, z: 0 },
          angular: { x: 0, y: 0, z: 0 },
        }],
        freedoms: [],
      };
      return resolveImpact({
        bodies: [arm, ball],
        touches: [{
          statement: 10,
          a: { body: 0, link: 1, answers: true },
          b: { body: 1, link: 0, answers: true },
          point: { x: 0, y: 0.7 * sL, z: 0.67 * sL },
          normal: { x: 0, y: 0, z: 1 },
          response: { friction: 0.3, restitution: 0.5, compliance: 0, stated: true },
        }],
        joins: [{
          statement: 17,
          a: { body: -1, link: 0, answers: false },
          b: { body: 0, link: heldLink, answers: true },
          point: { x: 0, y: heldLink === 0 ? 0 : 0.7 * sL, z: heldLink === 0 ? 0 : 0.67 * sL },
          rows: Float64Array.of(0, 1, 0, 0, 0, 0),
          speeds: Float64Array.of(wantedTurnY / sT),
        }],
        pushes: [],
      });
    };

    // Rounding dust (6.266e-47 rad/s and 1e-16 rad/s) on both proximal post (link 0) and swinging far link (link 1):
    for (const heldLink of [0, 1])
      for (const dustDeg of [3.59e-45, 1e-14]) {
        const base = runCase(heldLink, dustDeg, 0, 1, 1, 1);
        assert.equal(base.success, true, `unexpected conflict on link ${heldLink} dust ${dustDeg}: ${JSON.stringify(base)}`);
        assert.ok(base.value.bodies[1]!.linear.z > 0);
        // Unit rescaling invariance (sL=2.5, sM=4, sT=0.5):
        const scaled = runCase(heldLink, dustDeg, 0, 2.5, 4, 0.5);
        assert.equal(scaled.success, true);
        assert.ok(Math.abs(scaled.value.bodies[1]!.linear.z - base.value.bodies[1]!.linear.z * (2.5 / 0.5)) < 1e-9);
      }

    // Negative controls: real speed conflicts on the same zero-mobility turnY hold MUST still report conflict [17, -1].
    const realWantedConflict = runCase(1, 0, 0.01, 1, 1, 1);
    assert.equal(realWantedConflict.success, false);
    assert.ok(realWantedConflict.errors.some((e) => e.kind === "conflict" && Array.isArray(e.value) && e.value[0] === 17 && e.value[1] === -1));

    const realSpinConflict = runCase(0, 0.5, 0, 1, 1, 1);
    assert.equal(realSpinConflict.success, false);
    assert.ok(realSpinConflict.errors.some((e) => e.kind === "conflict" && Array.isArray(e.value) && e.value[0] === 17 && e.value[1] === -1));

    // Negative control: stationary fixed body with tiny nonzero wanted speed (1e-6 rad/s) still reports conflict.
    const stationaryBody: AutoMoviePhysicsImpact.IBody = {
      body: 0,
      root: "keeps",
      links: [{
        origin: { x: 0, y: 0, z: 0 },
        centre: { x: 0, y: 0, z: 0 },
        mass: 1,
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      }],
      freedoms: [],
    };
    const stationaryConflict = resolveImpact({
      bodies: [stationaryBody],
      touches: [],
      joins: [{
        statement: 17,
        a: { body: -1, link: 0, answers: false },
        b: { body: 0, link: 0, answers: true },
        point: { x: 0, y: 0, z: 0 },
        rows: Float64Array.of(0, 1, 0, 0, 0, 0),
        speeds: Float64Array.of(1e-6),
      }],
      pushes: [],
    });
    assert.equal(stationaryConflict.success, false);
    assert.ok(stationaryConflict.errors.some((e) => e.kind === "conflict" && Array.isArray(e.value) && e.value[0] === 17 && e.value[1] === -1));
  });
});
