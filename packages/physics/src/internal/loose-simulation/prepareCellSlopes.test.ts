import assert from "node:assert/strict";
import { test } from "vitest";

import { moveRows } from "./moveRows";
import { keepSlopes } from "./keepSlopes";
import { prepareCellSlopes } from "./prepareCellSlopes";
import { pressVolume } from "./pressVolume";
import { yieldMeshes } from "./yieldMeshes";
import { withLooseWorkspace } from "./withLooseWorkspace";

test("a sweep transforms each active tetrahedron once until the wear or mesh changes", (): void => {
  const identity: number[] = [1, 0, -0, 0, 1, 0, 0, 0, 1];
  const slopes: number[] = [-1, -1, -1, 1, 0, 0, -0, 1, 0, 0, 0, 1];
  for (const repeated of [true, false]) {
    for (const count of [4, 2, 4]) {
      const source = Array.from({ length: count * 12 }, (_, i) => count * slopes[i % 12]!);
      const wear = Array.from({ length: count * 9 }, (_, i) => identity[i % 9]!);
      wear[1] = count / 8;
      const input = source.slice();
      let reads: number = 0;
      for (const i of source.keys())
        Object.defineProperty(input, i, { get: () => { ++reads; return source[i]; } });
      const at = prepareCellSlopes(input, wear, repeated);
      assert.equal(reads, 0);
      for (const cell of repeated ? [1, 0, 1, 0, 0] : [1, 0])
        assert.deepEqual(at(cell), keepSlopes(source, wear, cell));
      assert.equal(reads, 72);

      let work = 0, live = 0;
      withLooseWorkspace({
        debit(resource, n = 1) {
          if (resource === "operations") work += n;
        },
        reserve(bytes) {
          live += bytes;
          return () => { live -= bytes; };
        },
      }, (workspace) => {
        const observed = prepareCellSlopes(source, wear, repeated, workspace);
        for (const cell of [1, 0, 1, 0, 0]) assert.deepEqual(observed(cell), keepSlopes(source, wear, cell));
        assert.equal(work, repeated ? 2 : 5);
        assert.equal(live, work * 12 * Float64Array.BYTES_PER_ELEMENT);
      });
      assert.equal(live, 0);
    }
  }
});

test.each([8, 16])("W46 inactive pressure reserves no gradients or pivots for %i cells", (count) => {
  const cells = Array.from({ length: count }, (_, i) => i);
  const empty = new Float64Array(0);
  for (const zeroSize of [false, true]) {
    const volume = {
      first: 0, sizes: new Float64Array(count).fill(zeroSize ? 0 : 1 / 6),
      mesh: { cells: Int32Array.from({ length: 4 * count }, (_, i) => i) },
      volume: { stiffness: 150, contraction: 0.25 },
    } as unknown as Parameters<typeof pressVolume>[1];
    const events: number[] = [];
    const places = new Float64Array(12 * count).fill(3);
    const before = places.slice();
    const forces = new Float64Array(places.length).fill(-1);
    const pressure = withLooseWorkspace({
      reserve(bytes) {
        events.push(bytes);
        return () => { events.push(-bytes); };
      },
      debit() { assert.fail("inactive cell reached the solver"); },
    }, (workspace) => pressVolume({
      length: 1 / 60, places, before, forces, lightness: new Float64Array(4 * count),
      states: empty, inerts: empty, thrusts: empty, moved: empty, workspace,
    }, volume, () => assert.fail("inactive gradient"), zeroSize ? cells : [], 0));
    const fixed = 8 * (count + 9 + 9 + 24 + 2 + 4);
    assert.deepEqual(events, [fixed, -fixed]);
    assert.deepEqual(pressure, new Float64Array(count));
    assert.deepEqual(places, before);
    assert.ok(forces.every((value) => value === -1));
  }
});

test("W46 pressure reuses the two-row solve and charges each cold gradient once", () => {
  const slopes = [-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (const count of [8, 16]) for (const stretch of [1, 2, 1]) {
    const cells = Array.from({ length: count }, (_, i) => i);
    const source = cells.flatMap(() => slopes);
    const wear = cells.flatMap(() => identity);
    const places = Float64Array.from(cells.flatMap(() => [0, 0, 0, stretch, 0, 0, 0, 1, 0, 0, 0, 1]));
    const volume = {
      first: 0, sizes: new Float64Array(count).fill(1 / 6),
      mesh: { cells: Int32Array.from({ length: 4 * count }, (_, k) => k) },
      volume: { stiffness: 150, contraction: 0.25 },
    } as unknown as Parameters<typeof pressVolume>[1];
    const bytes = 8 * (count + 48);
    const limit = bytes + 96 * count + 16;
    for (const budget of [limit - 1, limit, Infinity]) {
      const reservations: number[] = [];
      const released: number[] = [];
      let live = 0, work = 0, traversed = 0;
      const solve = () => withLooseWorkspace({
        reserve(size) {
          if (live + size > budget) throw new Error("pressure scratch refused");
          reservations.push(size);
          live += size;
          return () => {
            released.push(size);
            live -= size;
          };
        },
        debit(resource, n = 1) {
          if (resource === "operations") work += n;
          if (resource === "traversed") traversed += n;
        },
      }, (workspace) => {
        const gradients = prepareCellSlopes(source, wear, true, workspace);
        const before = places.slice();
        const forces = new Float64Array(places.length);
        const empty = new Float64Array(0);
        const sweep = {
          length: 1 / 60, places, before, forces, lightness: new Float64Array(4 * count),
          states: empty, inerts: empty, thrusts: empty, moved: empty, workspace,
        };
        for (const order of [cells, [...cells].reverse()]) {
          forces.fill(0);
          const pressure = pressVolume(sweep, volume, gradients, order, 0.02);
          // Only the gradients and fixed reservation survive each pass.
          const pass = order === cells ? 1 : 2;
          assert.equal(live, pass * bytes + 96 * count);
          assert.deepEqual(released, new Array<number>(pass).fill(16));
          // Fixed points. mu V = 10, 1 - 2 nu = 1/2. At F = diag(x,1,1)
          // the volume term is 20(x - 1.5) and the shape term is 10 F.
          for (const cell of cells) {
            const expected = 20 * (stretch - 1.5);
            assert.equal(pressure[cell], expected);
            assert.ok(Math.abs(forces[12 * cell + 3]! + 10 * stretch + expected) < 1e-12);
            assert.ok(Math.abs(forces[12 * cell + 7]! + 10 + stretch * expected) < 1e-12);
          }
          assert.deepEqual(places, before);
          if (budget === limit) break;
        }
      });
      if (budget < limit) {
        assert.throws(solve, /pressure scratch refused/);
        // The final cold gradient is refused after live pivot use.
        assert.deepEqual(released, [16, ...new Array<number>(count - 1).fill(96), bytes]);
      } else {
        solve();
        const passes = budget === limit ? 1 : 2;
        assert.equal(work, count * (1 + 10 * passes));
        assert.equal(traversed, 0);
        assert.deepEqual(reservations, [bytes, 96, 16, ...new Array<number>(count - 1).fill(96),
          ...(passes === 2 ? [bytes, 16] : [])]);
      }
      assert.equal(live, 0);
    }
  }
});

test("unequal mobile cells match an independent two-row solve and fresh matrix in either order", () => {
  const cells = [0, 1];
  const xs = [2, 0.75];
  const sizes = Float64Array.of(1 / 6, 1 / 12);
  const volume = {
    first: 0, sizes, mesh: { cells: Int32Array.from({ length: 8 }, (_, k) => k) },
    volume: { stiffness: 150, contraction: 0.25 },
  } as unknown as Parameters<typeof pressVolume>[1];
  const slopes = cells.flatMap(() => [-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const wear = cells.flatMap(() => [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const before = Float64Array.from(xs.flatMap((x) => [0, 0, 0, x, 0, 0, 0, 1, 0, 0, 0, 1]));
  const empty = new Float64Array(0);
  const lightness = Float64Array.of(1, 1, 1, 1, 3, 3, 3, 3);
  const fresh = () => ({
    length: 0.125, before, lightness, places: before.slice(), forces: new Float64Array(24),
    states: empty, inerts: empty, thrusts: empty, moved: empty,
  });
  const gradients = prepareCellSlopes(slopes, wear, true);
  for (const order of [cells, [1, 0], cells]) {
    const sweep = fresh();
    const baseline = fresh();
    const pressure = pressVolume(sweep, volume, gradients, order, 0);
    for (const i of order) {
      const x = xs[i]!;
      // For F = diag(x,1,1), the shape and volume rows have squared
      // lengths 2 and 2(1+2x²), and dot product 6x / |F|.
      const norm = Math.sqrt(x * x + 2);
      const give = 1 / (60 * sizes[i]!);
      const mobility = lightness[4 * i]! / 64;
      const a = give + 2 * mobility;
      const b = 6 * x * mobility / norm;
      const c = give / 2 + 2 * (1 + 2 * x * x) * mobility;
      const determinant = a * c - b * b;
      const shape = (c * norm - b * (x - 1.5)) / determinant;
      const size = (a * (x - 1.5) - b * norm) / determinant;
      assert.ok(Math.abs(pressure[i]! - size) < 1e-12);
      const row = [-x, -1, -1, x, 0, 0, 0, 1, 0, 0, 0, 1].map((v) => v / norm);
      const cofactor = [-1, -x, -x, 1, 0, 0, 0, x, 0, 0, 0, x];
      // The fresh-matrix path reserves a four-entry copy and two pivots
      // for each call. Compare its reported cost on the same mobile rows.
      const reserved: number[] = [];
      let live = 0, traversed = 0, work = 0;
      const independent = withLooseWorkspace({
        reserve(bytes) {
          reserved.push(bytes);
          live += bytes;
          return () => { live -= bytes; };
        },
        debit(resource, amount = 1) {
          if (resource === "traversed") traversed += amount;
          if (resource === "operations") work += amount;
        },
      }, (workspace) => moveRows({ ...baseline, workspace }, [0, 1, 2, 3].map((k) => 4 * i + k),
        Float64Array.from([...row, ...cofactor]), Float64Array.of(norm, x - 1.5),
        Float64Array.of(give, 0, 0, give / 2)));
      assert.deepEqual(reserved, [48]);
      assert.deepEqual([live, traversed, work], [0, 64, 8]);
      assert.ok(Math.abs(independent[1]! - size) < 1e-12);
      for (let k = 0; k < 12; ++k) {
        const slot = 12 * i + k;
        const force = -shape * row[k]! - size * cofactor[k]!;
        const position = before[slot]! + mobility * force;
        for (const actual of [sweep, baseline]) {
          assert.ok(Math.abs(actual.forces[slot]! - force) < 1e-12);
          assert.ok(Math.abs(actual.places[slot]! - position) < 1e-12);
        }
      }
    }
  }
});

// Columns of F are the three moving corners of the unit tetrahedron.
function principalCell(x: number, y: number, xy: number, yx: number, yields: number) {
  const places = Float64Array.of(0, 0, 0, x, yx, 0, xy, y, 0, 0, 0, 1);
  const wear = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
  const slopes = Float64Array.of(-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1);
  const volume = {
    first: 0, wear: 0, sizes: Float64Array.of(1 / 6), slopes,
    mesh: { cells: Uint32Array.of(0, 1, 2, 3), parents: Uint32Array.of(0) },
    volume: { yields },
  };
  const shape = { sheets: [], volumes: [volume] };
  return {
    wear,
    next: () => yieldMeshes(
      shape as unknown as Parameters<typeof yieldMeshes>[0],
      shape as unknown as Parameters<typeof yieldMeshes>[1],
      places, wear, [prepareCellSlopes(slopes, wear, true)],
    ),
  };
}

test.each([8, 16])("W46 mixed shear reuses only live gradients through yield and undo at %i cells", (count) => {
  const unit = [-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  const slopes = Float64Array.from({ length: 12 * count }, (_, i) => unit[i % 12]!);
  const wear = Float64Array.from({ length: 9 * count }, (_, i) => Number(i % 9 % 4 === 0));
  const sizes = new Float64Array(count).fill(1 / 6);
  sizes[count - 1] = 0;
  const mesh = { cells: Uint32Array.from({ length: count * 4 }, (_, i) => i) };
  const places = new Float64Array(12 * count);
  for (const limit of [0.01, 2 ** -38]) {
    const volume = { first: 0, wear: 0, sizes, slopes, mesh, volume: { yields: limit } };
    const shape = { sheets: [], volumes: [volume] };
    const run = (reuse: boolean) => {
      const reads = new Uint32Array(count);
      const watched = new Proxy(slopes, {
        get(source, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads[Math.floor(Number(key) / 12)]!;
          return Reflect.get(source, key, source);
        },
      });
      const gradients = prepareCellSlopes(watched, wear, reuse);
      const apply = () => yieldMeshes(
        shape as unknown as Parameters<typeof yieldMeshes>[0],
        shape as unknown as Parameters<typeof yieldMeshes>[1],
        places, wear, [gradients],
      );
      let first: Float64Array | undefined;
      for (const direction of [1, -1, 1]) {
        for (let cell = 0; cell < count; ++cell) {
          const g = direction * (limit === 0.01 ? [1 / 128, 1 / 64, 1 / 32][cell % 3]! : 2 ** -34);
          places.set([0, 0, 0, 1, 0, 0, g, 1, 0, 0, 0, 1], 12 * cell);
        }
        const next = apply();
        assert.notEqual(next, wear);
        for (let cell = 0; cell < count; ++cell) {
          const g = places[12 * cell + 6]!;
          const at = 9 * cell;
          // Simple shear has log stretches ±asinh(g/2), 0. After
          // subtracting the elastic part the inverse flow has this xy term.
          const excess = Math.asinh(Math.abs(g) / 2) - limit;
          if (excess <= 0 || !sizes[cell])
            assert.deepEqual(next.slice(at, at + 9), wear.slice(at, at + 9));
          else {
            const expected = -direction * Math.sinh(excess) / Math.sqrt(1 + g * g / 4);
            for (const slot of [at + 1, at + 3])
              assert.ok(Math.abs(next[slot]! - expected) <= 16 * Number.EPSILON);
          }
        }
        if (first && direction === 1) assert.deepEqual(next, first);
        first ??= next;
      }
      assert.equal(reads[count - 1], 0);
      for (const n of reads.slice(0, -1)) {
        assert.ok(n > 0);
        if (reuse) assert.ok(n <= 36);
        else assert.ok(n > 36);
      }
      return first;
    };
    assert.deepEqual(run(true), run(false));
  }
});

test.each([-1, 1])("subthreshold principal shear keeps permanent strain with sign %i", (sign) => {
  // Simple shear has log stretches ±asinh(s/2), 0. At s = 2^-34
  // the magnitude lies strictly between 2^-38 and 2^-34. The inverse
  // plastic stretch is symmetric with shear opposite to the displacement.
  const s = sign * 2 ** -34;
  const elastic = principalCell(1, 1, s, 0, 2 ** -34);
  assert.equal(elastic.next(), elastic.wear);
  const plastic = principalCell(1, 1, s, 0, 2 ** -38);
  const next = plastic.next();
  assert.notEqual(next, plastic.wear);
  for (const at of [1, 3]) {
    // sinh(asinh(|s|/2) - yield) / sqrt(1+s²/4) lies in (|s|/4, |s|/2).
    const shear = -sign * next[at]!;
    assert.ok(shear > Math.abs(s) / 4 && shear < Math.abs(s) / 2);
  }
  assert.deepEqual(plastic.wear, Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1));
});

test.each([-1, 1])("subthreshold principal shear preserves a rotated yield decision %i", (sign) => {
  // An exact 45-degree change of basis maps diag(1+a,1-a) to
  // [[1,a],[a,1]]. Both have the same principal stretches.
  const a = sign * 2 ** -35;
  for (const limit of [2 ** -34, 2 ** -38]) {
    const diagonal = principalCell(1 + a, 1 - a, 0, 0, limit);
    const rotated = principalCell(1, 1, a, a, limit);
    const direct = diagonal.next();
    const turned = rotated.next();
    assert.equal(direct === diagonal.wear, limit > Math.abs(a));
    assert.equal(turned === rotated.wear, limit > Math.abs(a));
    if (direct !== diagonal.wear) {
      const expected = (direct[0]! - direct[4]!) / 2;
      assert.ok(sign * expected < 0);
      assert.ok(Math.abs(turned[1]! - expected) <= 16 * Number.EPSILON);
      assert.ok(Math.abs(turned[3]! - expected) <= 16 * Number.EPSILON);
    }
  }
});

test("a zero-area sheet skips wear views and a live facet yields without changing its neighbors", () => {
  for (const count of [0, 1, 8, 16]) {
    const wear = new Float64Array(3 * count);
    let views = 0, geometryReads = 0;
    Object.defineProperty(wear, "subarray", { value: (start: number, end: number) => {
      ++views;
      return new Float64Array(wear.buffer, start * 8, end - start);
    } });
    const areas = new Float64Array(count);
    const sheet = {
      first: 0, wear: 0, sheet: { yields: 0.25 }, areas,
      slopes: new Proxy(Float64Array.from({ length: 6 * count }, (_, i) => [-1, -1, 1, 0, 0, 1][i % 6]!), {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) {
            ++geometryReads;
            assert.ok(Number(key) >= 6 * (count - 1));
          }
          return Reflect.get(target, key, target);
        },
      }),
      mesh: { cells: Int32Array.from({ length: 3 * count }, (_, i) => i % 3) },
    };
    const shape = { sheets: [sheet], volumes: [] };
    const run = () => yieldMeshes(
      shape as unknown as Parameters<typeof yieldMeshes>[0],
      shape as unknown as Parameters<typeof yieldMeshes>[1],
      Float64Array.of(0, 0, 0, 2, 0, 0, 0, 1, 0), wear, [],
    );
    assert.equal(run(), wear);
    assert.equal(views, 0);
    assert.equal(geometryReads, 0);
    if (!count) continue;
    areas[count - 1] = 0.5;
    const expected = new Float64Array(3 * count);
    expected[3 * count - 3] = 0.75;
    assert.deepEqual(run(), expected);
    assert.equal(views, 1);
    assert.ok(geometryReads > 0);
    geometryReads = 0;
    areas.fill(0);
    assert.equal(run(), wear);
    assert.equal(geometryReads, 0);
    assert.equal(views, 1);
    assert.ok(wear.every((value) => value === 0));
  }
});
test("unit tetrahedron gradients follow shear and corner order without retaining a previous sweep", (): void => {
  const slopes = [-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  const wear = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  for (const shear of [0.25, -0.5, 0.25]) {
    wear[1] = shear;
    const shifted = [-1, -1 - shear, -1, 1, shear, 0, 0, 1, 0, 0, 0, 1];
    for (const start of [0, 3]) {
      const rotated = (values: number[]) => [...values.slice(start), ...values.slice(0, start)];
      const at = prepareCellSlopes(rotated(slopes), wear, true);
      const gradient = at(0);
      assert.deepEqual(Array.from(gradient), rotated(shifted));
      assert.equal(at(0), gradient);
    }
  }
});
