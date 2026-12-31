import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigSolid, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IImpactAim } from "./IImpactAim";
import type { IImpactPush } from "./IImpactPush";
import type { IImpactResidual } from "./IImpactResidual";
import type { IImpactSystem } from "./IImpactSystem";
import { STILL } from "./STILL";
import { composeImpactSystem } from "./composeImpactSystem";
import { composeMass } from "./composeMass";
import { factorSymmetric } from "./factorSymmetric";
import { prepareContact } from "./prepareContact";
import { prepareImpactBody } from "./prepareImpactBody";
import { pushTogether } from "./pushTogether";
import { resolveImpact } from "./resolveImpact";
import { resolveRounds } from "./resolveRounds";
import { solveHalfSymmetric } from "./solveHalfSymmetric";
import { solveSymmetric } from "./solveSymmetric";
import { stepTogether } from "./stepTogether";
import { writeImpactShares } from "./writeImpactShares";

describe("impact optimization guards (W16, R9)", (): void => {
  test("factorSymmetric drops massless and dependent rows in one pass without restarting (W16)", (): void => {
    const size: number = 6;
    // Rows 0, 1, 4 are independent SPD; row 2 is zero (massless); row 3 = row 0 + row 1 (dependent); row 5 is zero.
    const raw: Float64Array = new Float64Array(size * size);
    const setSym = (i: number, j: number, v: number): void => {
      raw[i * size + j] = v;
      raw[j * size + i] = v;
    };
    setSym(0, 0, 4);
    setSym(0, 1, 1);
    setSym(1, 1, 3);
    setSym(4, 4, 5);
    setSym(0, 4, 0.5);
    setSym(1, 4, -0.5);
    // Row 3 = row 0 + row 1 -> dependent on {0, 1}.
    for (let j: number = 0; j < size; ++j) {
      const v: number = raw[0 * size + j]! + raw[1 * size + j]!;
      setSym(3, j, v);
    }
    setSym(3, 3, raw[0]! + 2 * raw[1]! + raw[1 * size + 1]!);

    let matrixReads: number = 0;
    const counted: Float64Array = new Proxy(raw, {
      get: (target, prop) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++matrixReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const factored = factorSymmetric(counted, size);
    assert.equal(factored.broken, -1);
    assert.deepEqual(factored.kept, [0, 1, 4]);
    assert.deepEqual(factored.dropped, [2, 3, 5]);
    assert.equal(factored.size, 3);
    // Single-pass reads each diagonal once plus strictly lower entries of kept columns (< size*(size+1)/2 = 21).
    assert.ok(matrixReads <= (size * (size + 1)) / 2, `got ${matrixReads} reads`);

    // Verify exact solve on the 3x3 kept submatrix A * x = b.
    const xTrue: readonly [number, number, number] = [1.5, -2.0, 0.75];
    const kept = factored.kept;
    const rhs: Float64Array = new Float64Array(3);
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j)
        rhs[i] += raw[kept[i]! * size + kept[j]!]! * xTrue[j]!;
    const solved: Float64Array = solveSymmetric(factored, rhs);
    for (let i: number = 0; i < 3; ++i)
      assert.ok(Math.abs(solved[i]! - xTrue[i]!) < 1e-12);
  });

  test("pushTogether warm-start converges to equal impulses with fewer inverse reads than cold start (R9)", (): void => {
    // 4 coupled normal-only contacts (stacked bodies: tridiagonal Delassus matrix).
    const size: number = 4;
    const rawInverse: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < size; ++i) {
      rawInverse[i * size + i] = 2.0;
      if (i > 0) {
        rawInverse[i * size + (i - 1)] = -0.8;
        rawInverse[(i - 1) * size + i] = -0.8;
      }
    }
    const speeds: Float64Array = Float64Array.of(-2, -1.5, -1, -0.5);
    const aims: readonly IImpactAim[] = [0, 1, 2, 3].map((row) => ({
      contact: prepareContact(row, Float64Array.of(rawInverse[row * size + row]!), 0, {
        friction: 0,
        restitution: 0,
        stated: false,
      }),
      aim: 0,
      fixed: null,
    }));

    const run = (initial?: IImpactPush): { readonly result: IImpactPush; readonly reads: number } => {
      let reads: number = 0;
      const inverse: Float64Array = new Proxy(rawInverse, {
        get: (target, prop) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      const system: IImpactSystem = {
        rows: [],
        inverse,
        speeds: speeds.slice(),
        scales: Float64Array.of(2, 1.5, 1, 0.5),
      };
      return { result: pushTogether(system, aims, undefined, initial), reads };
    };

    const cold = run();
    // Perturb converged solution slightly to mimic warm-starting after a newly driven contact.
    const warmPushes: Float64Array = cold.result.pushes.slice();
    warmPushes[3] = 0;
    const warmSpeeds: Float64Array = speeds.slice();
    for (let k: number = 0; k < size; ++k)
      for (let l: number = 0; l < size; ++l)
        warmSpeeds[l] += rawInverse[l * size + k]! * warmPushes[k]!;
    const warm = run({ pushes: warmPushes, speeds: warmSpeeds });

    for (let i: number = 0; i < size; ++i)
      assert.ok(
        Math.abs(warm.result.pushes[i]! - cold.result.pushes[i]!) < 1e-10,
        `push[${i}]: warm=${warm.result.pushes[i]} cold=${cold.result.pushes[i]}`,
      );
    assert.ok(
      warm.reads < cold.reads,
      `expected warm reads (${warm.reads}) < cold reads (${cold.reads})`,
    );
  });

  test("IM1 and IM2: branch-induced factorization and half-solve cut tree solve reads and preserve impact outcomes", (): void => {
    const buildTreeBody = (branchLen: number): AutoMoviePhysicsImpact.IBody => {
      const branches: number = 4;
      const linkCount: number = 1 + branches * branchLen;
      const links: AutoMoviePhysicsImpact.ILink[] = Array.from({ length: linkCount }, (_, i) => ({
        origin: { x: i * 0.2, y: 0, z: 0 },
        mass: 1 + 0.1 * (i % 3),
        centre: { x: i * 0.2 + 0.1, y: 0.05, z: 0 },
        inertia: Float64Array.of(0.05, 0.06, 0.07, 0, 0, 0),
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      }));
      const freedoms: AutoMoviePhysicsImpact.IFreedom[] = [];
      for (let b: number = 0; b < branches; ++b) {
        const start: number = 1 + b * branchLen;
        const end: number = start + branchLen - 1;
        for (let l: number = start; l <= end; ++l)
          freedoms.push({
            link: l,
            last: end,
            turns: true,
            axis: { x: 0, y: 0, z: 1 },
            place: { x: l * 0.2, y: 0, z: 0 },
            state: "free",
          });
      }
      return { body: 0, root: "keeps", links, freedoms };
    };

    const origin = { x: 0, y: 0, z: 0 };
    for (const branchLen of [4, 8]) {
      const size: number = 4 * branchLen;
      const body: AutoMoviePhysicsImpact.IBody = buildTreeBody(branchLen);
      const prepared = prepareImpactBody(body, 0, origin, [])!;
      assert.ok(prepared !== null);
      assert.equal(prepared.mass.size, size);

      // Count lower-factor and scale reads during a single full solve (IM2 branch sparsity + #8326 unscaled fast path).
      let solveReads: number = 0;
      let solveScaleReads: number = 0;
      assert.equal(prepared.mass.unscaled, true);
      const countedMass = {
        ...prepared.mass,
        lower: new Proxy(prepared.mass.lower, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++solveReads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        }),
        scale: new Proxy(prepared.mass.scale, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++solveScaleReads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        }),
      };
      const rhs: Float64Array = Float64Array.from({ length: size }, (_, i) => (i + 1) * 0.25);
      const solved: Float64Array = solveSymmetric(countedMass, rhs);
      assert.equal(solveScaleReads, 0, `#8326 unscaled solveSymmetric must not read scale (got ${solveScaleReads})`);
      // Sparse branch solve visits each ancestor pair twice (L^T and L) plus N diagonals: 4 * branchLen * (branchLen - 1) + size.
      const branchBound: number = 4 * branchLen * (branchLen - 1) + size;
      assert.ok(solveReads <= branchBound, `IM2 solveReads=${solveReads} exceeded branch bound ${branchBound} for N=${size}`);

      // Count lower-factor and scale reads when writing 8 contact rows (IM1 half-solve + #8326 unscaled fast path).
      let shareReads: number = 0;
      let shareScaleReads: number = 0;
      const sharePrepared = {
        ...prepared,
        mass: {
          ...prepared.mass,
          lower: new Proxy(prepared.mass.lower, {
            get(target, prop) {
              if (typeof prop === "string" && /^\d+$/.test(prop)) ++shareReads;
              const val: unknown = Reflect.get(target, prop, target);
              return typeof val === "function" ? val.bind(target) : val;
            },
          }),
          scale: new Proxy(prepared.mass.scale, {
            get(target, prop) {
              if (typeof prop === "string" && /^\d+$/.test(prop)) ++shareScaleReads;
              const val: unknown = Reflect.get(target, prop, target);
              return typeof val === "function" ? val.bind(target) : val;
            },
          }),
        },
      };
      const rows = Array.from({ length: 8 }, (_, r) =>
        writeImpactShares(
          [body],
          [sharePrepared],
          [[{ body: 0, link: 1 + (r % 4) * branchLen + branchLen - 1, answers: true }, 1]],
          { x: 0, y: 0, z: 1 },
          { x: 0, y: 1, z: 0 },
          origin,
        ),
      );
      assert.equal(shareScaleReads, 0, `#8326 unscaled solveHalfSymmetric must not read scale (got ${shareScaleReads})`);
      // Sparse half-solve on 8 single-branch tip rows visits ONLY the active branch's strict ancestors
      // (branchLen * (branchLen - 1) / 2 off-diagonals per row; 0 diagonal reads, 0 visits to the other 3 branches).
      const exactActiveAncestorReads: number = 8 * ((branchLen * (branchLen - 1)) / 2);
      assert.ok(shareReads > 0, "expected nonzero ancestor reads on active branch");
      assert.equal(
        shareReads,
        exactActiveAncestorReads,
        `IM1 shareReads=${shareReads} != exact active-branch ancestor count ${exactActiveAncestorReads} for N=${size}`,
      );

      // Independent dense reference (recomposed from composeMass without parents) for Delassus parity within 1e-12.
      const rawMass: Float64Array = composeMass(body.links, prepared.movements, origin);
      const denseMass = factorSymmetric(rawMass, size);
      // Positive control: dense solve without parents reads O(N^2) lower entries (> sparse solveReads).
      let denseSolveReads: number = 0;
      const countedDense = {
        ...denseMass,
        lower: new Proxy(denseMass.lower, {
          get(target, prop) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++denseSolveReads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        }),
      };
      const denseSolved: Float64Array = solveSymmetric(countedDense, rhs);
      assert.ok(denseSolveReads > solveReads, `expected dense reads ${denseSolveReads} > sparse reads ${solveReads}`);
      for (let k: number = 0; k < size; ++k)
        assert.ok(Math.abs(solved[k]! - denseSolved[k]!) < 1e-12, `solve(${k}): ${solved[k]} vs ${denseSolved[k]}`);

      const sys = composeImpactSystem(rows);
      for (let i: number = 0; i < 8; ++i) {
        const refMoved = solveSymmetric(denseMass, rows[i]![0]!.read);
        for (let j: number = 0; j < 8; ++j) {
          let expected: number = 0;
          const rj = rows[j]![0]!.read;
          for (let k: number = 0; k < size; ++k) expected += rj[k]! * refMoved[k]!;
          assert.ok(
            Math.abs(sys.inverse[j * 8 + i]! - expected) < 1e-12,
            `Delassus(${j},${i}): got ${sys.inverse[j * 8 + i]}, expected ${expected}`,
          );
        }
      }

      // End-to-end positive control: resolveImpact with a real contact impulse matches full velocity change.
      const tip: number = branchLen;
      const hitBody: AutoMoviePhysicsImpact.IBody = {
        ...body,
        links: body.links.map((l, idx) => (idx === tip ? { ...l, linear: { x: 0, y: -2, z: 0 } } : l)),
      };
      const impact = resolveImpact({
        bodies: [hitBody],
        touches: [{
          statement: 0,
          a: { body: -1, link: 0, answers: false },
          b: { body: 0, link: tip, answers: true },
          point: { x: (tip + 0.5) * 0.2, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          response: { friction: 0, restitution: 0, compliance: 0, stated: true },
        }],
        joins: [],
        pushes: [],
      });
      assert.equal(impact.success, true);
      assert.ok(impact.value.touches[0]!.impulse.y > 0);
      assert.ok(impact.value.bodies[0]!.rates[0]! > 0);
      assert.ok(solved.length === size);
    }
  });

  test("Finding 1: IM1 preserves loosened-join conflict when a touch breaks a held join", (): void => {
    const makeUnitBody = (bodyId: number, vx: number): AutoMoviePhysicsImpact.IBody => ({
      body: bodyId,
      root: "answers",
      links: [{
        origin: { x: 0, y: 0, z: 0 },
        mass: 1,
        centre: { x: 0, y: 0, z: 0 },
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        linear: { x: vx, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      }],
      freedoms: [],
    });
    const joinWorldToA: AutoMoviePhysicsImpact.IJoin = {
      statement: 10,
      a: { body: -1, link: 0, answers: false },
      b: { body: 0, link: 0, answers: true },
      point: { x: 0, y: 0, z: 0 },
      rows: Float64Array.of(0, 0, 0, 1, 0, 0),
      speeds: Float64Array.of(-1),
    };
    const joinBToA: AutoMoviePhysicsImpact.IJoin = {
      statement: 20,
      a: { body: 1, link: 0, answers: false },
      b: { body: 0, link: 0, answers: true },
      point: { x: 0, y: 0, z: 0 },
      rows: Float64Array.of(0, 0, 0, 1, 0, 0),
      speeds: Float64Array.of(0),
    };
    const touchWorldToB: AutoMoviePhysicsImpact.ITouch = {
      statement: 30,
      a: { body: -1, link: 0, answers: false },
      b: { body: 1, link: 0, answers: true },
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
      response: { friction: 0, restitution: 0, compliance: 0, stated: true },
    };
    // Both join declaration orders must report a loosened-join conflict.
    for (const [joins, expectedStatement] of [
      [[joinWorldToA, joinBToA], 20],
      [[joinBToA, joinWorldToA], 10],
    ] as const) {
      const res = resolveImpact({
        bodies: [makeUnitBody(0, -1), makeUnitBody(1, -1)],
        touches: [touchWorldToB],
        joins: [...joins],
        pushes: [],
      });
      assert.equal(res.success, false, `expected conflict for order [${joins.map((j) => j.statement).join(",")}]`);
      assert.ok(
        res.errors.some((e) => e.kind === "conflict" && e.value === expectedStatement),
        `expected conflict on statement ${expectedStatement}, got ${JSON.stringify(res.errors)}`,
      );
      assert.ok(Math.abs(res.value.touches[0]!.impulse.x - 1) < 1e-12);
      assert.ok(Math.abs(res.value.bodies[1]!.linear.x) < 1e-12);
    }
    // Positive control: when neither side answers the join, no conflict is reported.
    const passiveRes = resolveImpact({
      bodies: [makeUnitBody(0, -1), makeUnitBody(1, -1)],
      touches: [touchWorldToB],
      joins: [{ ...joinBToA, b: { body: 0, link: 0, answers: false } }],
      pushes: [],
    });
    assert.equal(passiveRes.success, true);
  });

  test("Neon C: elastic 2 kg impact preserves exact 6.0 N*s impulse without sqrt squaring drift", (): void => {
    const make2Kg = (bodyId: number, vx: number): AutoMoviePhysicsImpact.IBody => ({
      body: bodyId,
      root: "answers",
      links: [{
        origin: { x: 0, y: 0, z: 0 },
        mass: 2,
        centre: { x: 0, y: 0, z: 0 },
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        linear: { x: vx, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      }],
      freedoms: [],
    });
    const res = resolveImpact({
      bodies: [make2Kg(0, 3), make2Kg(1, 0)],
      touches: [{
        statement: 1,
        a: { body: 0, link: 0, answers: true },
        b: { body: 1, link: 0, answers: true },
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 },
        response: { friction: 0, restitution: 1, compliance: 0, stated: true },
      }],
      joins: [],
      pushes: [],
    });
    assert.equal(res.success, true);
    assert.equal(res.value.touches[0]!.impulse.x, 6);
    assert.equal(res.value.bodies[0]!.linear.x, 0);
    assert.equal(res.value.bodies[1]!.linear.x, 3);
    assert.equal(2 * res.value.bodies[1]!.linear.x, 6);
  });

  test("Finding 5: branch-induced factorization preserves declaration-order dense rank decisions on near-dependent rows", (): void => {
    const size: number = 3;
    const raw: Float64Array = Float64Array.of(
      1, 0, 0.6,
      0, 1, 0.8,
      0.6, 0.8, 1.0000000000000004,
    );
    const parents: Int32Array = Int32Array.of(-1, 0, 1);
    const dense = factorSymmetric(raw, size);
    const sparse = factorSymmetric(raw, size, parents);
    assert.deepEqual(dense.kept, [0, 1]);
    assert.deepEqual(dense.dropped, [2]);
    assert.deepEqual(sparse.kept, dense.kept);
    assert.deepEqual(sparse.dropped, dense.dropped);
    assert.equal(sparse.size, dense.size);
  });

  test("Finding 6: open contact with zero tangential wish exerts zero tangential impulse in stepTogether and rejected trials do not pollute residual", (): void => {
    // Contact 0 (rows 0..2) is open with zero tangential wish; contact 1 (rows 3..5) is active and coupled to contact 0's tangent.
    const size: number = 6;
    const inverse: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < size; ++i) inverse[i * size + i] = 1;
    // Couple contact 0's tangent (row 1) to contact 1's normal (row 3).
    inverse[1 * size + 3] = 0.5;
    inverse[3 * size + 1] = 0.5;
    const block: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const aims: readonly IImpactAim[] = [
      { contact: prepareContact(0, block, 0, { friction: 0.5, restitution: 0, stated: true }), aim: 0, fixed: null },
      { contact: prepareContact(3, block, 0, { friction: 0.5, restitution: 0, stated: true }), aim: 0, fixed: null },
    ];
    // Contact 0 is separating (+1 m/s normal) with 0 tangential speed and 0 push -> open with 0 tangential wish.
    // Contact 1 is approaching (-2 m/s normal).
    const pushes: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0);
    const speeds: Float64Array = Float64Array.of(1, 0, 0, -2, 0, 0);
    const next: Float64Array = stepTogether(inverse, aims, pushes, speeds);
    // An open contact must have zero normal AND zero tangential impulse despite coupling to contact 1.
    assert.equal(next[0], 0);
    assert.equal(next[1], 0, `open contact got spurious tangential impulse ${next[1]}`);
    assert.equal(next[2], 0, `open contact got spurious tangential impulse ${next[2]}`);
    assert.ok(next[3]! > 0);
  });

  test("Finding 6b: coupled multi-corner frictional impact with 5-DOF tow join converges within STILL without undecided findings", (): void => {
    const inertia: number = (1 * (0.2 * 0.2 + 0.2 * 0.2)) / 12;
    const towed: AutoMoviePhysicsImpact.IBody = {
      body: 0,
      root: "answers",
      links: [{
        origin: { x: 0, y: 0.1, z: 0 },
        centre: { x: 0, y: 0.1, z: 0 },
        mass: 1,
        inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0),
        linear: { x: 0.15, y: -0.05, z: 0.4 },
        angular: { x: 0.2, y: 0.5, z: -0.1 },
      }],
      freedoms: [],
    };
    const corners: readonly (readonly [number, number])[] = [
      [-0.1, -0.1],
      [0.1, -0.1],
      [-0.1, 0.1],
      [0.1, 0.1],
    ];
    const touches: AutoMoviePhysicsImpact.ITouch[] = corners.map(([cx, cz], idx) => ({
      statement: idx + 1,
      a: { body: -1, link: 0, answers: false },
      b: { body: 0, link: 0, answers: true },
      point: { x: cx, y: 0, z: cz },
      normal: { x: 0, y: 1, z: 0 },
      response: { friction: 0.6, restitution: 0.1, compliance: 0, stated: true },
    }));
    // 5-DOF tow join fixing x, y, z, rx, rz (leaving turnY open) while tractor pulls along +z.
    const join: AutoMoviePhysicsImpact.IJoin = {
      statement: 10,
      a: { body: -1, link: 0, answers: false },
      b: { body: 0, link: 0, answers: true },
      point: { x: 0, y: 0.1, z: 0 },
      rows: Float64Array.of(
        1, 0, 0, 0, 0, 0,
        0, 0, 1, 0, 0, 0,
        0, 0, 0, 1, 0, 0,
        0, 0, 0, 0, 1, 0,
        0, 0, 0, 0, 0, 1,
      ),
      speeds: Float64Array.of(0, 0, 0, 0, 0.4),
    };
    const res = resolveImpact({ bodies: [towed], touches, joins: [join], pushes: [] });
    assert.equal(res.success, true);
    assert.equal(
      (res.warnings ?? []).filter((w) => w.kind === "undecided").length,
      0,
      `unexpected undecided warnings: ${JSON.stringify(res.warnings)}`,
    );
  });

  test("#8326: composeImpactSystem reads diag once per row (linear R=8 vs R=16) and guards extreme mass ranges", (): void => {
    const branchLen: number = 4;
    const links: AutoMoviePhysicsImpact.ILink[] = Array.from({ length: 1 + branchLen }, (_, i) => ({
      origin: { x: i * 0.2, y: 0, z: 0 },
      mass: 1 + 0.2 * i,
      centre: { x: i * 0.2 + 0.1, y: 0.05, z: 0 },
      inertia: Float64Array.of(0.05, 0.06, 0.07, 0, 0, 0),
      linear: { x: 0, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: 0 },
    }));
    const freedoms: AutoMoviePhysicsImpact.IFreedom[] = Array.from({ length: branchLen }, (_, k) => ({
      link: k + 1,
      last: branchLen,
      turns: true,
      axis: { x: 0, y: 0, z: 1 },
      place: { x: (k + 1) * 0.2, y: 0, z: 0 },
      state: "free" as const,
    }));
    const body: AutoMoviePhysicsImpact.IBody = { body: 0, root: "keeps", links, freedoms };
    const origin = { x: 0, y: 0, z: 0 };
    const prepared = prepareImpactBody(body, 0, origin, [])!;
    const rawMass: Float64Array = composeMass(body.links, prepared.movements, origin);
    const denseMass = factorSymmetric(rawMass, branchLen);

    const diagCounts: number[] = [];
    for (const rowCount of [8, 16]) {
      let diagReads: number = 0;
      const countedDiag: Float64Array = new Proxy(prepared.mass.diag!, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++diagReads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      const countedPrepared = {
        ...prepared,
        mass: { ...prepared.mass, diag: countedDiag },
      };
      const rows = Array.from({ length: rowCount }, (_, r) =>
        writeImpactShares(
          [body],
          [countedPrepared],
          [[{ body: 0, link: branchLen, answers: true }, 1]],
          { x: 0, y: 0, z: 1 + 0.05 * r },
          { x: 0, y: 1, z: 0 },
          origin,
        ),
      );
      const sys = composeImpactSystem(rows);
      diagCounts.push(diagReads);
      // Verify Delassus parity against independent dense solve within 1e-12.
      for (let i: number = 0; i < rowCount; ++i) {
        const refMoved: Float64Array = solveSymmetric(denseMass, rows[i]![0]!.read);
        for (let j: number = 0; j < rowCount; ++j) {
          let expected: number = 0;
          const rj: Float64Array = rows[j]![0]!.read;
          for (let k: number = 0; k < branchLen; ++k) expected += rj[k]! * refMoved[k]!;
          assert.ok(Math.abs(sys.inverse[j * rowCount + i]! - expected) < 1e-12);
        }
      }
    }
    // Exactly one diag read per active DOF per row (`R * branchLen`), strictly linear (2x) vs quadratic `R*(R+1)/2 * branchLen`.
    assert.deepEqual(diagCounts, [8 * branchLen, 16 * branchLen]);

    // Extreme mass ratio positive control: 1e-160 coupled with 1e+160 must trigger guard and remain finite/accurate.
    const extremeRaw: Float64Array = Float64Array.of(
      1e-160, 0.5,
      0.5, 1e+160,
    );
    const extremeParents: Int32Array = Int32Array.of(-1, 0);
    const extremeFactor = factorSymmetric(extremeRaw, 2, extremeParents);
    assert.equal(extremeFactor.unscaled, false, "extreme mass ratio must fall back from unscaled fast path");
    const extremeRhs: Float64Array = Float64Array.of(1e-80, 1e+80);
    const extremeSolved: Float64Array = solveSymmetric(extremeFactor, extremeRhs);
    assert.ok(extremeSolved[0]! > -Infinity && extremeSolved[0]! < Infinity);
    assert.ok(extremeSolved[1]! > -Infinity && extremeSolved[1]! < Infinity);
    const extremeHalf: Float64Array = solveHalfSymmetric(extremeFactor, Float64Array.of(1e-80, 1e+80));
    assert.ok(extremeHalf[0]! > -Infinity && extremeHalf[0]! < Infinity);
    assert.ok(extremeHalf[1]! > -Infinity && extremeHalf[1]! < Infinity);
    const extremeSys = composeImpactSystem([
      [{ body: 0, read: Float64Array.of(1e-80, 0), speed: 0, moved: null, half: extremeHalf, diag: extremeFactor.diag!, answers: true }],
    ]);
    assert.ok(extremeSys.inverse[0]! > 0 && extremeSys.inverse[0]! < Infinity);
  });

  test("#8615: pushTogether backs off rejected Newton trials, settles 4-corner wood box with rescaling invariance, and preserves undecided on exhausted solves", (): void => {
    // 1. Four-corner coplanar face-on wood box hitting stopped tractor face (Travel.manner geometry: 0.2m cube, m=1, mu=0.6, e=0)
    //    plus dimensional rescaling control (sL = 2.5, sM = 4.0).
    const runFourCorner = (sL: number, sM: number) => {
      const sideLen: number = 0.2 * sL;
      const half: number = 0.1 * sL;
      const inertia: number = (sM * (sideLen * sideLen + sideLen * sideLen)) / 12;
      const moving: AutoMoviePhysicsImpact.IBody = {
        body: 0,
        root: "answers",
        links: [{
          origin: { x: 0, y: half, z: 1.1 * sL },
          centre: { x: 0, y: half, z: 1.1 * sL },
          mass: sM,
          inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0),
          linear: { x: 0.02, y: 0, z: 0.6 },
          angular: { x: 0, y: 0.3 / sL, z: 0 },
        }],
        freedoms: [],
      };
      const stopped: AutoMoviePhysicsImpact.IBody = {
        body: 1,
        root: "keeps",
        links: [{
          origin: { x: 0, y: half, z: 1.3 * sL },
          centre: { x: 0, y: half, z: 1.3 * sL },
          mass: null,
          inertia: new Float64Array(6),
          linear: { x: 0, y: 0, z: 0 },
          angular: { x: 0, y: 0, z: 0 },
        }],
        freedoms: [],
      };
      const faceCorners: readonly (readonly [number, number])[] = [
        [-half, 0],
        [half, 0],
        [-half, sideLen],
        [half, sideLen],
      ];
      const touches: AutoMoviePhysicsImpact.ITouch[] = faceCorners.map(([cx, cy], idx) => ({
        statement: idx + 1,
        a: { body: 1, link: 0, answers: false },
        b: { body: 0, link: 0, answers: true },
        point: { x: cx, y: cy, z: 1.2 * sL },
        normal: { x: 0, y: 0, z: -1 },
        response: { friction: 0.6, restitution: 0, compliance: 0, stated: false },
      }));
      return resolveImpact({ bodies: [moving, stopped], touches, joins: [], pushes: [] });
    };
    const baseFace = runFourCorner(1, 1);
    const scaledFace = runFourCorner(2.5, 4);
    assert.equal(baseFace.success, true);
    assert.equal(scaledFace.success, true);
    assert.equal(
      (baseFace.warnings ?? []).filter((w) => w.kind === "undecided").length,
      0,
      `face-on 4-corner wood box emitted undecided: ${JSON.stringify(baseFace.warnings)}`,
    );
    assert.equal(
      (scaledFace.warnings ?? []).filter((w) => w.kind === "undecided").length,
      0,
      `rescaled 4-corner wood box emitted undecided: ${JSON.stringify(scaledFace.warnings)}`,
    );
    assert.ok(Math.abs(baseFace.value.bodies[0]!.linear.z) <= 1e-9);
    assert.ok(Math.abs(scaledFace.value.bodies[0]!.linear.x - baseFace.value.bodies[0]!.linear.x) <= 1e-9);
    assert.ok(Math.abs(scaledFace.value.bodies[0]!.linear.z - baseFace.value.bodies[0]!.linear.z) <= 1e-9);
    assert.ok(Math.abs(scaledFace.value.bodies[0]!.angular.y * 2.5 - baseFace.value.bodies[0]!.angular.y) <= 1e-7);

    // 2. Work bound on pushTogether: backing off rejected Newton trials converges below STILL with bounded inverse reads.
    const size: number = 6;
    const rawInverse: Float64Array = new Float64Array(size * size);
    for (let i: number = 0; i < size; ++i) rawInverse[i * size + i] = 1;
    rawInverse[0 * size + 3] = 0.7;
    rawInverse[3 * size + 0] = 0.7;
    rawInverse[1 * size + 4] = 0.4;
    rawInverse[4 * size + 1] = 0.4;
    let inverseReads: number = 0;
    const countedInverse: Float64Array = new Proxy(rawInverse, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++inverseReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const block: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const aims: readonly IImpactAim[] = [
      { contact: prepareContact(0, block, 0, { friction: 0.5, restitution: 0, stated: true }), aim: 0, fixed: null },
      { contact: prepareContact(3, block, 0, { friction: 0.5, restitution: 0, stated: true }), aim: 0, fixed: null },
    ];
    const residual: { max: number } = { max: 0 };
    const pushed = pushTogether(
      {
        rows: [],
        inverse: countedInverse,
        speeds: Float64Array.of(-1, 0.8, 0, -1, -0.8, 0),
        scales: Float64Array.of(1, 0.8, 1, 1, 0.8, 1),
      },
      aims,
      residual,
    );
    assert.ok(pushed.pushes[0]! > 0 && pushed.pushes[3]! > 0);
    assert.equal(residual.max, 0, `expected convergence below STILL, got residual ${residual.max}`);
    assert.ok(inverseReads <= 1500, `pushTogether read inverse ${inverseReads} times (exceeded backoff bound)`);

    // 3. Ill-conditioned exhausted-solve negative controls:
    //    (a) Direct pushTogether on an anisotropic Painleve sliding contact
    //        (W_nn=51, W_nt=50, W_t1=51, W_t2=1.0025, mu=1.065 -> sticking impossible, sliding slope ~ -0.0042 < 0)
    //        exhausts STEPS and reports residual > STILL.
    const illBlock: Float64Array = Float64Array.of(
      51, 50, 0,
      50, 51, 0,
      0, 0, 1.0025,
    );
    const illAims: readonly IImpactAim[] = [
      { contact: prepareContact(0, illBlock, 0, { friction: 1.065, restitution: 0, stated: true }), aim: 0, fixed: null },
    ];
    const illResidual: { max: number } = { max: 0 };
    pushTogether(
      {
        rows: [],
        inverse: illBlock,
        speeds: Float64Array.of(-1, 1e10, 3e9),
        scales: Float64Array.of(1, 1e10, 3e9),
      },
      illAims,
      illResidual,
    );
    assert.ok(illResidual.max > 1 / 1_073_741_824, `ill-conditioned pushTogether must report residual > STILL, got ${illResidual.max}`);

    //    (b) End-to-end resolveImpact negative control exercising the exhausted residual branch (resolveImpact.ts:221)
    //        directly (not the opposing-walls rest > 0 branch): anisotropic slender rod with Painleve slope ~ -0.0042
    //        so -speeds[0]/scales[0] ~ 8.2e-5 < ENDED (rest === 0) while residual.max = 0.5 > STILL.
    const nearJamRod: AutoMoviePhysicsImpact.IBody = {
      body: 0,
      root: "answers",
      freedoms: [],
      links: [{
        origin: { x: 0, y: 0, z: 0 },
        centre: { x: 0, y: 0, z: 0 },
        mass: 1,
        inertia: Float64Array.of(100, 100, 0.005, 0, 0, 0),
        linear: { x: 1e10, y: -1, z: 3e9 },
        angular: { x: 0, y: 0, z: 0 },
      }],
    };
    const exhaustedRes = resolveImpact({
      bodies: [nearJamRod],
      touches: [{
        statement: 1,
        a: { body: -1, link: 0, answers: false },
        b: { body: 0, link: 0, answers: true },
        point: { x: 0.5, y: -0.5, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        response: { friction: 1.065, restitution: 0, compliance: 0, stated: true },
      }],
      joins: [],
      pushes: [],
    });
    assert.equal(exhaustedRes.success, false, "exhausted near-jamming solve must report undecided error");
    const capFinding = exhaustedRes.errors.find(
      (f) =>
        f.kind === "undecided" &&
        /reached its step cap with (?:touch-bracket impulse residual|compression-input contact residual|post-projection contact residual)/.test(
          f.reason,
        ),
    );
    assert.ok(
      capFinding !== undefined,
      `expected exhausted step-cap undecided finding (resolveImpact.ts:221), got ${JSON.stringify(exhaustedRes.errors)}`,
    );
  });

  test("Social 4459: four-legged rubber walkers landing and bumping converge within STILL without undecided findings", (): void => {
    const feet: readonly (readonly [number, number])[] = [
      [0.1, 0.25],
      [-0.1, 0.25],
      [0.1, -0.25],
      [-0.1, -0.25],
    ];
    function makeWalker(
      bodyId: number,
      x: number,
      linear: { readonly x: number; readonly y: number; readonly z: number },
      angular: { readonly x: number; readonly y: number; readonly z: number },
      sL: number = 1,
      sM: number = 1,
      sT: number = 1,
    ): AutoMoviePhysicsImpact.IBody {
      const sV: number = sL / sT;
      const sW: number = 1 / sT;
      const sI: number = sM * sL * sL;
      return {
        body: bodyId,
        root: "answers",
        freedoms: [],
        links: [{
          origin: { x: x * sL, y: 0.4655 * sL, z: 0 },
          centre: { x: x * sL, y: 0.4655 * sL, z: 0 },
          mass: 20 * sM,
          inertia: Float64Array.of(0.6 * sI, 0.8 * sI, 0.3 * sI, 0, 0, 0),
          linear: { x: linear.x * sV, y: linear.y * sV, z: linear.z * sV },
          angular: { x: angular.x * sW, y: angular.y * sW, z: angular.z * sW },
        }],
      };
    }

    // Case 1: Single four-legged rubber walker landing obliquely, vertically, and at low gravity-step speed
    // (12 redundant rows on 6 DOF across rubber-on-wood and rubber-on-rubber friction).
    const singleCases: readonly {
      readonly linear: { readonly x: number; readonly y: number; readonly z: number };
      readonly angular: { readonly x: number; readonly y: number; readonly z: number };
      readonly friction: number;
      readonly sliding?: number;
    }[] = [
      { linear: { x: 0.6, y: -0.8, z: 0.1 }, angular: { x: 2, y: 5, z: -15 }, friction: 1 },
      { linear: { x: 1.5, y: -0.5, z: 0.2 }, angular: { x: 10, y: -20, z: 30 }, friction: 1 },
      { linear: { x: 0.2, y: -1.2, z: -0.05 }, angular: { x: -5, y: 12, z: -8 }, friction: 1 },
      { linear: { x: 0, y: -0.04, z: 0 }, angular: { x: 0, y: 0, z: 0 }, friction: 0.7745966692414834 },
      { linear: { x: 0, y: -0.04, z: 0 }, angular: { x: 0, y: 0, z: 0 }, friction: 0.6 },
      { linear: { x: 0, y: -1.96, z: 0 }, angular: { x: 0, y: 0, z: 0 }, friction: 0.7745966692414834, sliding: 0.6 },
      { linear: { x: 0.05, y: -0.01, z: 0 }, angular: { x: 0, y: 0, z: 0 }, friction: 0.7745966692414834 },
      { linear: { x: 0.5, y: -0.02, z: 0.1 }, angular: { x: 0, y: 0, z: 0 }, friction: 0.7745966692414834 },
    ];
    for (const [idx, c] of singleCases.entries()) {
      const res = resolveImpact({
        bodies: [makeWalker(0, 0, c.linear, c.angular)],
        touches: feet.map(([fx, fz], k) => ({
          statement: k + 1,
          a: { body: -1, link: 0, answers: false },
          b: { body: 0, link: 0, answers: true },
          point: { x: fx, y: 0, z: fz },
          normal: { x: 0, y: 1, z: 0 },
          response: {
            friction: c.friction,
            ...(c.sliding !== undefined ? { sliding: c.sliding } : {}),
            restitution: 0,
            compliance: 0,
            stated: true,
          },
        })),
        joins: [],
        pushes: [],
      });
      assert.equal(
        res.success,
        true,
        `single walker case ${idx} failed: ${res.success ? "" : res.errors.map((e) => e.reason).join(" | ")}`,
      );
      assert.equal(
        (res.warnings ?? []).filter((w) => w.kind === "undecided").length,
        0,
        `single walker case ${idx} undecided: ${JSON.stringify(res.warnings)}`,
      );
    }

    // Case 1b: Two trunks meeting face-to-face in mid-air at 4 box corners (chest bump, rubber on rubber, mu = 1).
    const trunkCorners: readonly (readonly [number, number])[] = [
      [0.05, 0.3],
      [-0.05, 0.3],
      [0.05, -0.3],
      [-0.05, -0.3],
    ];
    for (const [idx, bump] of [
      { vx: 0.25, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0 },
      { vx: 0.25, vy: 0.3, vz: 0.05, wx: 5, wy: -3, wz: 8 },
      { vx: 0.05, vy: -0.8, vz: 0.02, wx: -4, wy: 6, wz: -10 },
    ].entries()) {
      const res = resolveImpact({
        bodies: [
          makeWalker(0, 0, { x: bump.vx, y: bump.vy, z: bump.vz }, { x: bump.wx, y: bump.wy, z: bump.wz }),
          makeWalker(1, 0.2, { x: -bump.vx, y: bump.vy, z: -bump.vz }, { x: -bump.wx, y: -bump.wy, z: -bump.wz }),
        ],
        touches: trunkCorners.map(([dy, dz], k) => ({
          statement: k + 1,
          a: { body: 0, link: 0, answers: true },
          b: { body: 1, link: 0, answers: true },
          point: { x: 0.1, y: 0.4655 + 0.06 + dy, z: dz },
          normal: { x: 1, y: 0, z: 0 },
          response: { friction: 1, restitution: 0, compliance: 0, stated: true },
        })),
        joins: [],
        pushes: [],
      });
      assert.equal(
        res.success,
        true,
        `chest bump case ${idx} failed: ${res.success ? "" : res.errors.map((e) => e.reason).join(" | ")}`,
      );
      assert.equal(
        (res.warnings ?? []).filter((w) => w.kind === "undecided").length,
        0,
        `chest bump case ${idx} undecided: ${JSON.stringify(res.warnings)}`,
      );
    }

    // Case 2: Two four-legged rubber walkers landing side-by-side with coupled inter-walker leg contacts
    // (8 ground contacts + 2 inter-walker contacts = 30 frictional rows on 12 DOF).
    function runPair(sL: number, sM: number, sT: number) {
      const x1: number = 0.04738;
      const x2: number = 0.25262;
      const b1 = makeWalker(0, x1, { x: 0.4, y: -0.7, z: 0.05 }, { x: 4, y: -8, z: -12 }, sL, sM, sT);
      const b2 = makeWalker(1, x2, { x: -0.4, y: -0.7, z: -0.05 }, { x: -4, y: 8, z: 12 }, sL, sM, sT);
      const touches: AutoMoviePhysicsImpact.ITouch[] = [
        ...feet.map(([fx, fz], k) => ({
          statement: k + 1,
          a: { body: -1, link: 0, answers: false },
          b: { body: 0, link: 0, answers: true },
          point: { x: (x1 + fx) * sL, y: 0, z: fz * sL },
          normal: { x: 0, y: 1, z: 0 },
          response: { friction: 1, restitution: 0, compliance: 0, stated: true },
        })),
        ...feet.map(([fx, fz], k) => ({
          statement: k + 5,
          a: { body: -1, link: 0, answers: false },
          b: { body: 1, link: 0, answers: true },
          point: { x: (x2 + fx) * sL, y: 0, z: fz * sL },
          normal: { x: 0, y: 1, z: 0 },
          response: { friction: 1, restitution: 0, compliance: 0, stated: true },
        })),
        {
          statement: 9,
          a: { body: 0, link: 0, answers: true },
          b: { body: 1, link: 0, answers: true },
          point: { x: 0.15 * sL, y: 0.31 * sL, z: 0.25 * sL },
          normal: { x: 1, y: 0, z: 0 },
          response: { friction: 1, restitution: 0, compliance: 0, stated: true },
        },
        {
          statement: 10,
          a: { body: 0, link: 0, answers: true },
          b: { body: 1, link: 0, answers: true },
          point: { x: 0.15 * sL, y: 0.31 * sL, z: -0.25 * sL },
          normal: { x: 1, y: 0, z: 0 },
          response: { friction: 1, restitution: 0, compliance: 0, stated: true },
        },
      ];
      return resolveImpact({ bodies: [b1, b2], touches, joins: [], pushes: [] });
    }

    const basePair = runPair(1, 1, 1);
    assert.equal(
      basePair.success,
      true,
      `paired walkers failed: ${basePair.success ? "" : basePair.errors.map((e) => e.reason).join(" | ")}`,
    );
    assert.equal(
      (basePair.warnings ?? []).filter((w) => w.kind === "undecided").length,
      0,
      `paired walkers undecided: ${JSON.stringify(basePair.warnings)}`,
    );

    const scaledPair = runPair(3, 5, 2);
    assert.equal(
      scaledPair.success,
      true,
      `scaled paired walkers failed: ${scaledPair.success ? "" : scaledPair.errors.map((e) => e.reason).join(" | ")}`,
    );
    assert.ok(
      Math.abs(scaledPair.value.bodies[0]!.linear.y - (3 / 2) * basePair.value.bodies[0]!.linear.y) <= 1e-9,
    );

    // Case 3: Exact Social 4459 trailing [1.55, 1.8] geometry in simulateLoose
    // (two 4-legged rubber walkers on wood ground, knees 77.51 deg, hips -38.75 deg, x=0.04738 and x=0.25262).
    const level = { x: 0, y: 0, z: 0, w: 1 } as const;
    const zero = { x: 0, y: 0, z: 0 } as const;
    const constCurve = (
      kind: IAutoMovieStagedCurve["kind"],
      values: readonly number[],
    ): IAutoMovieStagedCurve => ({
      kind,
      width: values.length as 1 | 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    });
    const hipRad: number = AutoMovieGeometryMath.radians(-38.75);
    const kneeRad: number = AutoMovieGeometryMath.radians(77.51);
    const rotX = (rad: number) => ({ x: AutoMovieGeometryMath.sin(rad / 2), y: 0, z: 0, w: AutoMovieGeometryMath.cos(rad / 2) });
    const walkerRig = (id: string): IAutoMovieResolvedRig => {
      const solids: IAutoMovieRigSolid[] = [
        { kind: "box", id: "trunkHull", material: "rubber", halfExtents: { x: 0.1, y: 0.05, z: 0.3 }, transform: { position: { x: 0, y: 0.06, z: 0 }, rotation: level } },
        ...feet.flatMap(([hx, hz], leg): IAutoMovieRigSolid[] => {
          const sinH: number = AutoMovieGeometryMath.sin(hipRad);
          const cosH: number = AutoMovieGeometryMath.cos(hipRad);
          const thighCenter = { x: hx, y: -0.15 * cosH, z: hz - 0.15 * sinH };
          const kneePos = { x: hx, y: -0.3 * cosH, z: hz - 0.3 * sinH };
          const shankAngle: number = hipRad + kneeRad;
          const sinS: number = AutoMovieGeometryMath.sin(shankAngle);
          const cosS: number = AutoMovieGeometryMath.cos(shankAngle);
          const shankCenter = { x: kneePos.x, y: kneePos.y - 0.15 * cosS, z: kneePos.z - 0.15 * sinS };
          return [
            {
              kind: "capsule", id: `thigh${leg}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12,
              transform: { position: thighCenter, rotation: rotX(hipRad) },
            },
            {
              kind: "capsule", id: `shank${leg}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12,
              transform: { position: shankCenter, rotation: rotX(shankAngle) },
            },
          ];
        }),
      ];
      return {
        rig: {
          type: "rig", id,
          materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
          links: [{
            id: "trunk",
            mass: { mass: 20, centre: zero, moments: { x: 0.6, y: 0.8, z: 0.3 }, products: zero },
            solids,
          }],
        },
        digest: id,
        links: [{ id: "trunk", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
    };
    const sim = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [
        { body: 1, rig: walkerRig("one"), loose: [], pieces: null, shape: [] },
        { body: 2, rig: walkerRig("two"), loose: [], pieces: null, shape: [] },
      ],
      led: [{
        body: 0, link: 0,
        solid: { kind: "box", id: "hull", material: "wood", halfExtents: { x: 3, y: 0.5, z: 5 }, transform: { position: zero, rotation: level } },
        material: { id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 },
        move: { place: constCurve("place", [0, -0.5, 0]), attitude: constCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 1.55, end: 1.8 },
      start: [
        { part: { body: 1, link: null, loose: null }, places: Float64Array.of(0.04738, 0.4655, 0, 0, 0, 0, 1), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) },
        { part: { body: 2, link: null, loose: null }, places: Float64Array.of(0.25262, 0.4655, 0, 0, 0, 0, 1), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) },
      ],
      most: 1e12,
    });
    const simFindings = [...(sim.success ? [] : sim.errors), ...(sim.warnings ?? [])];
    const capFindings = simFindings.filter((f) => f.kind === "undecided");
    assert.equal(
      capFindings.length,
      0,
      `Social 4459 simulateLoose undecided findings: ${capFindings.map((f) => f.reason).join(" | ")}`,
    );

    // Case 4: Mid-air jump & chest bump [0.65, 1.05] (two walkers jumping from x=0 and x=0.30 toward each other
    // with vy=+1.962, vx=+-0.25, colliding mid-air at t~0.85 and landing on ground).
    const simAir = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [
        { body: 1, rig: walkerRig("one-air"), loose: [], pieces: null, shape: [] },
        { body: 2, rig: walkerRig("two-air"), loose: [], pieces: null, shape: [] },
      ],
      led: [{
        body: 0, link: 0,
        solid: { kind: "box", id: "hull", material: "wood", halfExtents: { x: 3, y: 0.5, z: 5 }, transform: { position: zero, rotation: level } },
        material: { id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 },
        move: { place: constCurve("place", [0, -0.5, 0]), attitude: constCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0.65, end: 1.1 },
      start: [
        { part: { body: 1, link: null, loose: null }, places: Float64Array.of(0, 0.52, 0, 0, 0, 0, 1), speeds: Float64Array.of(0.25, 1.962, 0, 0, 0, 0), rest: null, memory: new Float64Array(0) },
        { part: { body: 2, link: null, loose: null }, places: Float64Array.of(0.3, 0.52, 0, 0, 0, 0, 1), speeds: Float64Array.of(-0.25, 1.962, 0, 0, 0, 0), rest: null, memory: new Float64Array(0) },
      ],
      most: 1e12,
    });
    const airFindings = [...(simAir.success ? [] : simAir.errors), ...(simAir.warnings ?? [])];
    const airCap = airFindings.filter((f) => f.kind === "undecided");
    assert.equal(
      airCap.length,
      0,
      `Social 4459 mid-air bump undecided findings: ${airCap.map((f) => f.reason).join(" | ")}`,
    );

    // Case 5: Exact Social 77e8a3c2069 [1.55, 1.80] ground witness (zero thigh overlap,
    // single walker entering at x=0.015026423595455817, y=0.4655, vx=-0.04427611248477706,
    // hip=-39.08264166 deg, knee=78.16528332 deg, 4 feet on wood ground).
    const hipRad5: number = AutoMovieGeometryMath.radians(-39.08264166);
    const kneeRad5: number = AutoMovieGeometryMath.radians(78.16528332);
    const walkerRig5 = (id: string): IAutoMovieResolvedRig => {
      const solids: IAutoMovieRigSolid[] = [
        { kind: "box", id: "trunkHull", material: "rubber", halfExtents: { x: 0.1, y: 0.05, z: 0.3 }, transform: { position: { x: 0, y: 0.06, z: 0 }, rotation: level } },
        ...feet.flatMap(([hx, hz], leg): IAutoMovieRigSolid[] => {
          const sinH: number = AutoMovieGeometryMath.sin(hipRad5);
          const cosH: number = AutoMovieGeometryMath.cos(hipRad5);
          const thighCenter = { x: hx, y: -0.15 * cosH, z: hz - 0.15 * sinH };
          const kneePos = { x: hx, y: -0.3 * cosH, z: hz - 0.3 * sinH };
          const shankAngle: number = hipRad5 + kneeRad5;
          const sinS: number = AutoMovieGeometryMath.sin(shankAngle);
          const cosS: number = AutoMovieGeometryMath.cos(shankAngle);
          const shankCenter = { x: kneePos.x, y: kneePos.y - 0.15 * cosS, z: kneePos.z - 0.15 * sinS };
          return [
            {
              kind: "capsule", id: `thigh${leg}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12,
              transform: { position: thighCenter, rotation: rotX(hipRad5) },
            },
            {
              kind: "capsule", id: `shank${leg}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12,
              transform: { position: shankCenter, rotation: rotX(shankAngle) },
            },
          ];
        }),
      ];
      return {
        rig: {
          type: "rig", id,
          materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
          links: [{
            id: "trunk",
            mass: { mass: 20, centre: zero, moments: { x: 0.6, y: 0.8, z: 0.3 }, products: zero },
            solids,
          }],
        },
        digest: id,
        links: [{ id: "trunk", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
    };
    const simGround = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [
        { body: 1, rig: walkerRig5("one-ground"), loose: [], pieces: null, shape: [] },
        { body: 2, rig: walkerRig5("two-ground"), loose: [], pieces: null, shape: [] },
      ],
      led: [{
        body: 0, link: 0,
        solid: { kind: "box", id: "hull", material: "wood", halfExtents: { x: 3, y: 0.5, z: 5 }, transform: { position: zero, rotation: level } },
        material: { id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 },
        move: { place: constCurve("place", [0, -0.5, 0]), attitude: constCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      interval: { start: 1.55, end: 1.8 },
      start: [
        {
          part: { body: 1, link: null, loose: null },
          places: Float64Array.of(0.0003000308885501171, 0.4655, -5.895e-18, 0, -1.31e-54, -1.5e-36, 1),
          speeds: Float64Array.of(-0.08938992995698229, -4.58e-16, -1.02e-17, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        },
        {
          part: { body: 2, link: null, loose: null },
          places: Float64Array.of(0.29969996911144975, 0.4655, 5.906e-18, 0, 0, 0, 1),
          speeds: Float64Array.of(0.08938992995698233, -6.52e-16, 1.02e-17, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        },
      ],
      most: 1e12,
    });
    const groundFindings = [...(simGround.success ? [] : simGround.errors), ...(simGround.warnings ?? [])];
    const groundCap = groundFindings.filter((f) => f.kind === "undecided");
    assert.equal(
      groundCap.length,
      0,
      `Social 77e8a3c2069 ground [1.55,1.80] undecided findings: ${groundCap.map((f) => f.reason).join(" | ")}`,
    );

    // Case 5a: 9-link walker with non-firm shifted leg moves (1e-14 rate -> standsWithin === false -> shape.firm === false).
    const moveAt = (
      pos: { readonly x: number; readonly y: number; readonly z: number },
      rot: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
      rate: number,
    ) => ({
      place: {
        kind: "place" as const,
        width: 3 as const,
        times: Float64Array.of(1.55, 1.8),
        coefficients: Float64Array.of(pos.x, rate, 0, 0, pos.y, rate, 0, 0, pos.z, rate, 0, 0),
      },
      attitude: constCurve("attitude", [rot.x, rot.y, rot.z, rot.w]),
    });
    const walker9Links = (id: string) => {
      const links: {
        readonly id: string;
        readonly mass: {
          readonly mass: number;
          readonly centre: { readonly x: number; readonly y: number; readonly z: number };
          readonly moments: { readonly x: number; readonly y: number; readonly z: number };
          readonly products: { readonly x: number; readonly y: number; readonly z: number };
        };
        readonly solids: readonly IAutoMovieRigSolid[];
      }[] = [
        {
          id: "trunk",
          mass: { mass: 20, centre: zero, moments: { x: 0.6, y: 0.8, z: 0.3 }, products: zero },
          solids: [{ kind: "box", id: "trunkHull", material: "rubber", halfExtents: { x: 0.1, y: 0.05, z: 0.3 }, transform: { position: { x: 0, y: 0.06, z: 0 }, rotation: level } }],
        },
      ];
      const moves: (ReturnType<typeof moveAt> | null)[] = [null];
      const sinH: number = AutoMovieGeometryMath.sin(hipRad5);
      const cosH: number = AutoMovieGeometryMath.cos(hipRad5);
      const shankAngle: number = hipRad5 + kneeRad5;
      for (const [leg, [hx, hz]] of feet.entries()) {
        const kneePos = { x: hx, y: -0.3 * cosH, z: hz - 0.3 * sinH };
        links.push(
          {
            id: `thigh${leg}`,
            mass: { mass: 0, centre: zero, moments: zero, products: zero },
            solids: [{ kind: "capsule", id: `thigh${leg}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12, transform: { position: { x: 0, y: -0.15, z: 0 }, rotation: level } }],
          },
          {
            id: `shank${leg}`,
            mass: { mass: 0, centre: zero, moments: zero, products: zero },
            solids: [{ kind: "capsule", id: `shank${leg}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12, transform: { position: { x: 0, y: -0.15, z: 0 }, rotation: level } }],
          },
        );
        moves.push(
          moveAt({ x: hx, y: 0, z: hz }, rotX(hipRad5), 1e-14),
          moveAt(kneePos, rotX(shankAngle), 1e-14),
        );
      }
      const joints = links.slice(1).map(({ id: child }) => ({
        id: `joint-${child}`,
        parent: "trunk",
        child,
        frame: { position: zero, rotation: level },
        motion: { type: "axes" as const, axes: [] },
      }));
      const rig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig", id,
          materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
          links,
          joints,
        },
        digest: id,
        links: links.map(({ id: lid }, idx) => ({ id: lid, parent: idx === 0 ? -1 : 0, last: idx === 0 ? links.length - 1 : idx, joint: idx - 1, first: -1, count: 0 })),
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      return { rig, moves };
    };
    const w1 = walker9Links("one-shift");
    const w2 = walker9Links("two-shift");
    const simShifted = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [
        { body: 1, rig: w1.rig, loose: [], pieces: null, shape: [], moves: w1.moves },
        { body: 2, rig: w2.rig, loose: [], pieces: null, shape: [], moves: w2.moves },
      ],
      led: [{
        body: 0, link: 0,
        solid: { kind: "box", id: "hull", material: "wood", halfExtents: { x: 3, y: 0.5, z: 5 }, transform: { position: zero, rotation: level } },
        material: { id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 },
        move: { place: constCurve("place", [0, -0.5, 0]), attitude: constCurve("attitude", [0, 0, 0, 1]) },
      }],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      interval: { start: 1.55, end: 1.8 },
      start: [
        {
          part: { body: 1, link: null, loose: null },
          places: Float64Array.of(0.0003000308885501171, 0.4655, -5.895e-18, 0, -1.31e-54, -1.5e-36, 1),
          speeds: Float64Array.of(-0.08938992995698229, -4.58e-16, -1.02e-17, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        },
        {
          part: { body: 2, link: null, loose: null },
          places: Float64Array.of(0.29969996911144975, 0.4655, 5.906e-18, 0, 0, 0, 1),
          speeds: Float64Array.of(0.08938992995698233, -6.52e-16, 1.02e-17, 0, 0, 0),
          rest: null,
          memory: new Float64Array(0),
        },
      ],
      most: 1e12,
    });
    const shiftFindings = [...(simShifted.success ? [] : simShifted.errors), ...(simShifted.warnings ?? [])];
    const shiftCap = shiftFindings.filter((f) => f.kind === "undecided");
    assert.equal(
      shiftCap.length,
      0,
      `Social 77e8a3c2069 shifted ground [1.55,1.80] undecided findings: ${shiftCap.map((f) => f.reason).join(" | ")}`,
    );

    // Case 5b: Direct resolveImpact sweep of asymmetric 4-foot ground contacts
    // (x_left=-0.115, x_right=+0.085, z_front=+0.269, z_back=-0.231, rubber on wood mu=0.6..1.0),
    // verifying exact complementarity, Coulomb cone, zero artificial tangential nullspace rim trap,
    // dimensional rescaling invariance, and bounded inverse-read work on the old-red witness.
    const asymFeet: readonly (readonly [number, number])[] = [
      [0.084974, 0.2689],
      [-0.115026, 0.2689],
      [0.084974, -0.2311],
      [-0.115026, -0.2311],
    ];
    for (const footSet of [feet, asymFeet]) {
      for (const friction of [0.6, 0.8, 1.0]) {
        for (const vx of [-0.04427611248477706, -0.08938992995698229, -0.15, -0.4]) {
          for (const vy of [-0.001, -0.01, -0.040875, -0.2, -0.4]) {
            for (const [wx, wz] of [[0, 0], [-0.5, 0], [0.5, -0.5], [-2, 3], [1, -4]] as const) {
              const res = resolveImpact({
                bodies: [makeWalker(0, 0, { x: vx, y: vy, z: 0.01 }, { x: wx, y: 0, z: wz })],
                touches: footSet.map(([fx, fz], k) => ({
                  statement: k + 1,
                  a: { body: -1, link: 0, answers: false },
                  b: { body: 0, link: 0, answers: true },
                  point: { x: fx, y: 0, z: fz },
                  normal: { x: 0, y: 1, z: 0 },
                  response: { friction, restitution: 0, compliance: 0, stated: true },
                })),
                joins: [],
                pushes: [],
              });
              assert.equal(
                res.success,
                true,
                `walker slide (${footSet === feet ? "sym" : "asym"}, mu=${friction}, vx=${vx}, vy=${vy}, wx=${wx}, wz=${wz}) failed: ${res.success ? "" : res.errors.map((e) => e.reason).join(" | ")}`,
              );
              assert.equal(
                (res.warnings ?? []).filter((w) => w.kind === "undecided").length,
                0,
                `walker slide (mu=${friction}, vx=${vx}, vy=${vy}, wx=${wx}, wz=${wz}) undecided: ${JSON.stringify(res.warnings)}`,
              );
              // Independent Coulomb-cone & complementarity verification on every foot contact.
              for (const touch of res.value.touches) {
                const pn: number = touch.impulse.y;
                const pt: number = Math.sqrt(
                  touch.impulse.x * touch.impulse.x + touch.impulse.z * touch.impulse.z,
                );
                assert.ok(pn >= -1e-12, `negative normal impulse ${pn}`);
                assert.ok(
                  pt <= friction * Math.max(0, pn) + 1e-11,
                  `friction cone exceeded: |pt|=${pt} > ${friction * pn}`,
                );
              }
            }
          }
        }
      }
    }

    // Independent correctness + rescaling + inverse-read work proof on the exact old-red witness
    // (mu=0.6, vx=-0.04427611248477706, vy=-0.01) where unregularized Newton oscillated in a
    // 32-step period-2 cycle with +-0.08706 N*s opposing Z-squeeze trapped on the friction-cone rim.
    const witnessBase = resolveImpact({
      bodies: [makeWalker(0, 0.015026423595455817, { x: -0.04427611248477706, y: -0.01, z: 0 }, { x: 0, y: 0, z: 0 })],
      touches: feet.map(([fx, fz], k) => ({
        statement: k + 1,
        a: { body: -1, link: 0, answers: false },
        b: { body: 0, link: 0, answers: true },
        point: { x: 0.015026423595455817 + fx, y: 0, z: fz },
        normal: { x: 0, y: 1, z: 0 },
        response: { friction: 0.6, restitution: 0, compliance: 0, stated: true },
      })),
      joins: [],
      pushes: [],
    });
    assert.equal(witnessBase.success, true);
    // Symmetric X-Z slide must preserve exact Z-symmetry of net impulse and rigid-body motion
    // while every contact stays strictly inside its Coulomb friction cone.
    let netZ: number = 0;
    for (const touch of witnessBase.value.touches) {
      netZ += touch.impulse.z;
      const pn: number = touch.impulse.y;
      const pt: number = Math.sqrt(
        touch.impulse.x * touch.impulse.x + touch.impulse.z * touch.impulse.z,
      );
      assert.ok(pn >= -1e-12, `negative normal impulse ${pn}`);
      assert.ok(pt <= 0.6 * Math.max(0, pn) + 1e-11, `friction cone exceeded: ${pt} > ${0.6 * pn}`);
    }
    assert.ok(Math.abs(netZ) <= 1e-12, `net Z impulse must vanish by symmetry, got ${netZ}`);
    assert.ok(Math.abs(witnessBase.value.bodies[0]!.linear.z) <= 1e-12);
    assert.ok(Math.abs(witnessBase.value.bodies[0]!.angular.x) <= 1e-12);
    assert.ok(Math.abs(witnessBase.value.bodies[0]!.angular.y) <= 1e-12);
    const witnessScaled = resolveImpact({
      bodies: [makeWalker(0, 0.015026423595455817, { x: -0.04427611248477706, y: -0.01, z: 0 }, { x: 0, y: 0, z: 0 }, 3, 5, 2)],
      touches: feet.map(([fx, fz], k) => ({
        statement: k + 1,
        a: { body: -1, link: 0, answers: false },
        b: { body: 0, link: 0, answers: true },
        point: { x: (0.015026423595455817 + fx) * 3, y: 0, z: fz * 3 },
        normal: { x: 0, y: 1, z: 0 },
        response: { friction: 0.6, restitution: 0, compliance: 0, stated: true },
      })),
      joins: [],
      pushes: [],
    });
    assert.equal(witnessScaled.success, true);
    assert.ok(
      Math.abs(witnessScaled.value.bodies[0]!.linear.x - (3 / 2) * witnessBase.value.bodies[0]!.linear.x) <= 1e-11,
    );
    assert.ok(
      Math.abs(witnessScaled.value.bodies[0]!.linear.y - (3 / 2) * witnessBase.value.bodies[0]!.linear.y) <= 1e-11,
    );

    // Direct pushTogether inverse-read work proof on the 4-foot witness (converges in a few steps
    // instead of exhausting all 32 steps).
    const witnessBody = makeWalker(0, 0, { x: -0.04427611248477706, y: -0.01, z: 0 }, { x: 0, y: 0, z: 0 });
    const witnessOrigin = { x: 0, y: 0, z: 0 };
    const witnessPrep = prepareImpactBody(witnessBody, 0, witnessOrigin, [])!;
    const witnessRows = feet.flatMap(([fx, fz]) => {
      const arm = { x: fx, y: 0, z: fz };
      const axes = [
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { x: 1, y: 0, z: 0 },
      ];
      return axes.map((axis) =>
        writeImpactShares(
          [witnessBody],
          [witnessPrep],
          [[{ body: 0, link: 0, answers: true }, 1]],
          {
            x: arm.y * axis.z - arm.z * axis.y,
            y: arm.z * axis.x - arm.x * axis.z,
            z: arm.x * axis.y - arm.y * axis.x,
          },
          axis,
          witnessOrigin,
        ),
      );
    });
    const witnessSys = composeImpactSystem(witnessRows);
    const witnessContacts = feet.map((_, k) => {
      const row: number = 3 * k;
      const block = new Float64Array(9);
      for (let r: number = 0; r < 3; ++r)
        for (let c: number = 0; c < 3; ++c)
          block[3 * r + c] = witnessSys.inverse[(row + r) * 12 + (row + c)]!;
      return prepareContact(row, block, 0, { friction: 0.6, restitution: 0, stated: true });
    });
    let witnessReads: number = 0;
    const countedInv = new Proxy(witnessSys.inverse, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++witnessReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const witnessResidual: { max: number } = { max: 0 };
    pushTogether(
      { ...witnessSys, inverse: countedInv },
      witnessContacts.map((contact) => ({ contact, aim: 0, fixed: null })),
      witnessResidual,
      undefined,
      witnessContacts,
    );
    assert.equal(witnessResidual.max, 0, `expected exact convergence, got residual ${witnessResidual.max}`);
    // Old 32-step period-2 stall performed >15,000 inverse reads and still failed; regularized nullspace
    // clearing converges within a small fraction of that budget.
    assert.ok(witnessReads <= 4000, `pushTogether read inverse ${witnessReads} times on 4-foot witness`);

    // Extreme-rescaling and fail-closed controls (05bf8af2a0c follow-up):
    // 1. Extreme mass/velocity scaling pushing impulses near 1e160 and 1e-170 must not overflow or
    //    underflow 2D tangent norms in residualOf, projectCone, or stepTogether.
    for (const scale of [1e158, 1e-168]) {
      const extInv: Float64Array = Float64Array.of(
        1, 0, 0, 0, 0, 0,
        0, 1, 0, 0, 0, 0,
        0, 0, 1, 0, 0, 0,
        0, 0, 0, 1, 0, 0,
        0, 0, 0, 0, 1, 0,
        0, 0, 0, 0, 0, 1,
      );
      const extContacts = [0, 3].map((row) => {
        const block = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
        return prepareContact(row, block, 0, { friction: 0.5, restitution: 0, stated: true });
      });
      const extSpeeds = Float64Array.of(-scale, 2 * scale, 2 * scale, -scale, -2 * scale, 2 * scale);
      const extScales = Float64Array.of(scale, 2 * scale, 2 * scale, scale, 2 * scale, 2 * scale);
      const extResidual: { max: number } = { max: 0 };
      const extRes = pushTogether(
        { rows: [], inverse: extInv, speeds: extSpeeds, scales: extScales },
        extContacts.map((contact) => ({ contact, aim: 0, fixed: null })),
        extResidual,
        undefined,
        extContacts,
      );
      assert.equal(extResidual.max, 0, `extreme scale ${scale} failed with residual ${extResidual.max}`);
      for (const row of [0, 3]) {
        const pn: number = extRes.pushes[row]!;
        const pt: number = AutoMovieGeometryMath.hypot(extRes.pushes[row + 1]!, extRes.pushes[row + 2]!);
        assert.ok(Math.abs(pn - scale) <= 1e-12 * scale, `scale=${scale} pn=${pn}`);
        assert.ok(Math.abs(pt - 0.5 * scale) <= 1e-12 * scale, `scale=${scale} pt=${pt}`);
        assert.ok(Math.abs(extRes.speeds[row]!) <= 1e-12 * scale);
      }
    }

    // 2. Non-finite initial state must fail closed (never treat NaN ratio as 0 residual).
    const nanBlock: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const nanContacts = [0, 3].map((row) =>
      prepareContact(row, nanBlock, 0, { friction: 0.5, restitution: 0, stated: true }),
    );
    const nanInv: Float64Array = Float64Array.of(
      1, 0, 0, 0, 0, 0,
      0, 1, 0, 0, 0, 0,
      0, 0, 1, 0, 0, 0,
      0, 0, 0, 1, 0, 0,
      0, 0, 0, 0, 1, 0,
      0, 0, 0, 0, 0, 1,
    );
    const nanResidual: { max: number } = { max: 0 };
    pushTogether(
      {
        rows: [],
        inverse: nanInv,
        speeds: Float64Array.of(NaN, 1, 0, -1, 1, 0),
        scales: Float64Array.of(1, 1, 1, 1, 1, 1),
      },
      nanContacts.map((contact) => ({ contact, aim: 0, fixed: null })),
      nanResidual,
      undefined,
      nanContacts,
    );
    assert.ok(nanResidual.max > 1 / 1_073_741_824, `non-finite state must fail closed, got ${nanResidual.max}`);
  });

  test("separates discarded pre-driven trials from accepted residuals, retains compression inputs to restitution, and reports timestamp/pair/row provenance", (): void => {
    // 1. Clean post-cone velocity reconstruction: verify pushTogether speeds === begin + inverse * pushes
    //    and postProjection matches independent complementarity recomputation on a 2-contact coupled system.
    const cInv = Float64Array.of(
      2.0, 0.3, 0.0, 0.4, 0.1, 0.0,
      0.3, 1.5, 0.1, 0.1, 0.3, 0.0,
      0.0, 0.1, 1.4, 0.0, 0.0, 0.2,
      0.4, 0.1, 0.0, 1.8, -0.2, 0.0,
      0.1, 0.3, 0.0, -0.2, 1.6, 0.1,
      0.0, 0.0, 0.2, 0.0, 0.1, 1.3,
    );
    const cBegin = Float64Array.of(-1.2, 0.8, -0.4, -0.9, -0.6, 0.5);
    const cScales = Float64Array.of(1.2, 1.2, 1.2, 0.9, 0.9, 0.9);
    const cContacts = [0, 3].map((row) => {
      const blk = new Float64Array(9);
      for (let r: number = 0; r < 3; ++r)
        for (let c: number = 0; c < 3; ++c)
          blk[3 * r + c] = cInv[(row + r) * 6 + (row + c)]!;
      return prepareContact(row, blk, 0, { friction: 0.7, restitution: 0, stated: true });
    });
    const cRes: IImpactResidual = { max: 0 };
    const cOut = pushTogether(
      { rows: [], inverse: cInv, speeds: cBegin.slice(), scales: cScales },
      cContacts.map((contact) => ({ contact, aim: 0, fixed: null })),
      cRes,
      undefined,
      cContacts,
    );
    assert.equal(cRes.max, 0);
    for (let r: number = 0; r < 6; ++r) {
      let expectedV: number = cBegin[r]!;
      for (let c: number = 0; c < 6; ++c) expectedV += cInv[r * 6 + c]! * cOut.pushes[c]!;
      assert.ok(Math.abs(cOut.speeds[r]! - expectedV) <= 1e-12, `row ${r}: ${cOut.speeds[r]} vs ${expectedV}`);
    }
    for (const row of [0, 3]) {
      const pn: number = cOut.pushes[row]!;
      const pt: number = AutoMovieGeometryMath.hypot(cOut.pushes[row + 1]!, cOut.pushes[row + 2]!);
      assert.ok(pn >= 0 && pt <= 0.7 * pn + 1e-12);
      assert.ok(cOut.speeds[row]! >= -STILL * cScales[row]! * 4);
    }

    // 2. Used compression input feeding restitution (restitution = 0.5, stated = false):
    //    Anisotropic Painleve block (W_nn=51, W_nt=50, W_t1=51, W_t2=1.0025, mu=1.065) fails to
    //    settle in compression; even though the subsequent fixed-normal restitution call has zero
    //    residual, resolveRounds MUST retain the compression residual with phase="compression"
    //    and source="compression-input".
    const illBlock = Float64Array.of(
      51, 50, 0,
      50, 51, 0,
      0, 0, 1.0025,
    );
    const restContact = prepareContact(0, illBlock, 0, { friction: 1.065, restitution: 0.5, stated: false });
    const restCheck: IImpactResidual = { max: 0 };
    const restPushes = new Float64Array(3);
    resolveRounds(
      {
        rows: [],
        inverse: illBlock,
        speeds: Float64Array.of(-1, 1e10, 3e9),
        scales: Float64Array.of(1, 1e10, 3e9),
      },
      [restContact],
      restPushes,
      restCheck,
    );
    assert.ok(restCheck.max > STILL, `expected retained compression-input residual > STILL, got ${restCheck.max}`);
    assert.equal(restCheck.phase, "compression");
    assert.equal(restCheck.source, "compression-input");
    assert.equal(restCheck.row, 0);

    // 3. Discarded pre-driven subset trial vs accepted expanded solve in resolveRounds:
    //    Contact 0 alone is the same Painleve illBlock (slope < 0, jams in subset trial) and couples
    //    with W_03 = +6, W_13 = +6.5, W_33 = 1 (strictly SPD, Schur det = 10.25 > 0) to frictionless
    //    contact 1 (initially non-nearing at +0.01). Contact 0 drives contact 1 negative
    //    ((6 - 6.5 * 1.065) * p0 < 0); once contact 1 joins, effective Schur slope becomes
    //    15 - 1.065 * 11 = +3.285 > 0 and the accepted expanded solve converges to max === 0,
    //    while the discarded subset trial stays isolated in discardedMax > STILL!
    const drivenInv = Float64Array.of(
      51, 50, 0, 6, 0, 0,
      50, 51, 0, 6.5, 0, 0,
      0, 0, 1.0025, 0, 0, 0,
      6, 6.5, 0, 1, 0, 0,
      0, 0, 0, 0, 1, 0,
      0, 0, 0, 0, 0, 1,
    );
    const drivenContacts = [
      prepareContact(0, illBlock, 0, { friction: 1.065, restitution: 0, stated: true }),
      prepareContact(3, Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1), 0, { friction: 0, restitution: 0, stated: true }),
    ];
    const drivenRes: IImpactResidual = { max: 0 };
    const drivenPushes = new Float64Array(6);
    const drivenBegin = Float64Array.of(-1, 1e10, 3e9, 0.01, 0, 0);
    const drivenSpeeds = drivenBegin.slice();
    const drivenRest = resolveRounds(
      {
        rows: [],
        inverse: drivenInv,
        speeds: drivenSpeeds,
        scales: Float64Array.of(1, 1e10, 3e9, 1, 1, 1),
      },
      drivenContacts,
      drivenPushes,
      drivenRes,
    );
    assert.equal(drivenRest, 0);
    assert.equal(drivenRes.max, 0, `accepted expanded solve must converge with max=0, got ${drivenRes.max}`);
    assert.ok(
      (drivenRes.discardedMax ?? 0) > STILL,
      `discarded pre-driven subset trial must be recorded separately in discardedMax > STILL, got ${drivenRes.discardedMax}`,
    );
    // Independently verify final velocities === drivenBegin + drivenInv * drivenPushes.
    for (let r: number = 0; r < 6; ++r) {
      let expectedV: number = drivenBegin[r]!;
      for (let c: number = 0; c < 6; ++c) expectedV += drivenInv[r * 6 + c]! * drivenPushes[c]!;
      assert.ok(
        Math.abs(drivenSpeeds[r]! - expectedV) <= 1e-11 * Math.max(1, Math.abs(expectedV)),
        `driven row ${r}: ${drivenSpeeds[r]} vs ${expectedV}`,
      );
    }

    // 4. resolveImpact timestamp, representative vs actual pair, statement, and row-block provenance:
    const badRes = resolveImpact({
      second: 1.55,
      bodies: [
        {
          body: 7,
          root: "answers",
          freedoms: [],
          links: [{
            origin: { x: 0, y: 0, z: 0 },
            centre: { x: 0, y: 0, z: 0 },
            mass: 1,
            inertia: Float64Array.of(100, 100, 0.005, 0, 0, 0),
            linear: { x: 1e10, y: -1, z: 3e9 },
            angular: { x: 0, y: 0, z: 0 },
          }],
        },
        {
          body: 12,
          root: "keeps",
          freedoms: [],
          links: [{
            origin: { x: 0, y: 0, z: 0 },
            centre: { x: 0, y: 0, z: 0 },
            mass: null,
            inertia: new Float64Array(6),
            linear: { x: 0, y: 0, z: 0 },
            angular: { x: 0, y: 0, z: 0 },
          }],
        },
      ],
      touches: [
        {
          statement: 41,
          a: { body: 1, link: 0, answers: false },
          b: { body: 0, link: 0, answers: true },
          point: { x: 0.5, y: -0.5, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          response: { friction: 1.065, restitution: 0, compliance: 0, stated: true },
        },
      ],
      joins: [],
      pushes: [],
    });
    const provFindings = [
      ...(badRes.success ? [] : badRes.errors),
      ...(badRes.warnings ?? []),
    ].filter((f) => f.kind === "undecided");
    assert.ok(provFindings.length >= 1, "ill-conditioned near-jamming rod must preserve undecided finding");
    const reason: string = provFindings[0]!.reason;
    assert.ok(reason.includes("at second 1.55"), `expected exact strike second in: ${reason}`);
    assert.ok(reason.includes("around body 7"), `expected representative global body 7 in: ${reason}`);
    assert.ok(reason.includes(`still above ${STILL}`), `expected unchanged STILL in: ${reason}`);
    assert.ok(/phase (compression|restitution|final-cap) round \d+/.test(reason), `expected phase/round in: ${reason}`);
    assert.ok(/touch 0 stmt 41 pair body 12\.0-body 7\.0 rows 0\.\.2/.test(reason), `expected actual pair/statement/row block in: ${reason}`);
  });
});
