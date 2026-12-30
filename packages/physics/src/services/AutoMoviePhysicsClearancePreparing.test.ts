import type { IAutoMovieRigSolid, IAutoMovieRigSolidMesh, IAutoMovieRigidTransform, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";

describe("Solids that are asked for distances", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const at = (x: number, y: number, z: number): IAutoMovieRigidTransform => ({ position: { x, y, z }, rotation: still });
  const prepare = (links: readonly AutoMoviePhysicsClearancePreparing.ILink[]): IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared, AutoMoviePhysicsClearancePreparing.IPrepared> =>
    AutoMoviePhysicsClearancePreparing.prepare({ links });
  const surface = (positions: readonly number[], indices: readonly number[], closed: boolean): IAutoMovieRigSolidMesh => ({
    kind: "mesh", id: "surface", material: "stone", transform: at(0, 0, 0), positions: Float64Array.from(positions), indices: Uint32Array.from(indices), closed,
  });
  const alone = (solid: IAutoMovieRigSolidMesh): readonly AutoMoviePhysicsClearancePreparing.ILink[] => [{ parent: -1, line: null, solids: [solid] }];
  const CORNERS: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
  const SIDES: readonly number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
  const within = (balls: Float64Array, link: number, x: number, y: number, z: number): boolean => {
    const [cx = 0, cy = 0, cz = 0, radius = 0] = balls.subarray(4 * link, 4 * link + 4);
    return Math.hypot(x - cx, y - cy, z - cz) <= radius + 1e-12;
  };

  test("restores the original hierarchy after replacing one immutable selection", () => {
    const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
    const mesh = surface(CORNERS, SIDES, true);
    const links = alone(mesh);
    const first = select({ links });
    assert.ok(first.success);
    for (const changed of [surface(CORNERS, [0, 1, 9], true), mesh]) {
      const result = select({ links: alone(changed) });
      assert.deepEqual(result, prepare(alone(structuredClone(changed))));
      assert.equal(result.success, changed === mesh);
      if (changed === mesh) {
        assert.deepEqual(result, first);
        assert.equal(result.value.trees[0]![0], first.value.trees[0]![0]);
      }
    }
  });

  test("refreshes a reused list before evicting the least recent selection", () => {
    const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
    const mesh = surface(CORNERS, SIDES, true);
    const make = () => ({ links: [{ parent: -1, line: null, solids: [mesh, mesh] }] });
    const hot = make();
    const cold = make();
    const first = select(hot).value.links[0]!.solids;
    const second = select(cold).value.links[0]!.solids;
    for (let i = 0; i < 254; ++i) select(make());
    assert.equal(select(hot).value.links[0]!.solids, first);
    select(make());
    assert.equal(select(hot).value.links[0]!.solids, first);
    assert.notEqual(select(cold).value.links[0]!.solids, second);
  });

  test("selections prepare each immutable shape once and repeat faults in request order", () => {
    const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
    const mesh = surface(CORNERS, SIDES, true);
    const broken = surface(CORNERS, [0, 1, 6], true);
    const origin = at(0, 0, 0);
    let reads = 0;
    const ball = { kind: "sphere" as const, id: "ball", material: "stone", radius: 1,
      get transform() { ++reads; return origin; },
    };
    const moved = { ...ball, transform: at(1, 0, 0) };
    reads = 0;
    const link = { parent: -1, line: null, solids: [mesh, ball] };
    const first = select({ links: [link] });
    assert.ok(first.success);
    const initial = reads;
    assert.ok(initial > 0);
    const links = [
      { ...link, solids: [broken, moved] },
      { ...link, parent: 0, solids: [ball, mesh, broken] },
    ];
    const second = select({ links });
    assert.equal(reads, initial);
    assert.equal(second.success, false);
    assert.deepEqual(second, prepare(links));
    assert.ok(first.value.trees[0]![0] && first.value.cores[0]![1]);
    assert.equal(first.value.trees[0]![0], second.value.trees[1]![1]);
    assert.equal(first.value.cores[0]![1], second.value.cores[1]![0]);
    assert.notEqual(first.value.cores[0]![1], second.value.cores[0]!.at(-1));
    const temporary = { ...ball };
    const chosen = { links: [{ ...link, solids: [temporary] }] };
    const once = select(chosen, new Set([temporary]));
    assert.notEqual(once.value.cores[0]![0], select(chosen).value.cores[0]![0]);
  });

  test("the ball of a link holds every corner of its solids", (): void => {
    const prepared = prepare([
      { parent: -1, line: null, solids: [{ kind: "box", id: "slab", material: "stone", halfExtents: { x: 2, y: 0.1, z: 1 }, transform: at(1, 0, 0) }] },
      { parent: 0, line: { x: 0, y: 1, z: 0 }, solids: [
        { kind: "sphere", id: "one", material: "stone", radius: 0.5, transform: at(0, 0, 0) },
        { kind: "sphere", id: "two", material: "stone", radius: 0.1, transform: at(3, 0, 0) },
      ] },
      { parent: 1, line: null, solids: [] },
      { parent: -1, line: null, solids: [surface([0, 0, 0, 4, 0, 0, 0, 3, 0], [0, 1, 2], false)] },
      { parent: -1, line: null, solids: [{ kind: "cylinder", id: "drum", material: "stone", radius: 0.3, halfLength: 0.4, transform: at(0, 1, 0) }] },
    ]);
    assert.ok(prepared.success);
    const { balls } = prepared.value;
    for (const x of [-1, 3]) for (const y of [-0.1, 0.1]) for (const z of [-1, 1]) assert.ok(within(balls, 0, x, y, z));
    assert.ok(within(balls, 1, -0.5, 0, 0) && within(balls, 1, 3.1, 0, 0));
    assert.equal(balls[11], 0);
    assert.ok(within(balls, 3, 0, 0, 0) && within(balls, 3, 4, 0, 0) && within(balls, 3, 0, 3, 0));
    // The ball through the three corners of this triangle has the radius 2.5.
    assert.ok(Math.abs((balls[15] ?? 0) - 2.5) < 1e-12);
    // The rim of the drum is 0.5 from its middle, and the prism around it hardly more.
    assert.ok(within(balls, 4, 0.3, 1.4, 0) && within(balls, 4, 0, 0.6, 0.3) && (balls[19] ?? 1) < 0.5 * 1.0013);
  });

  test("each kind of solid has the form that it needs and no other", (): void => {
    const prepared = prepare([{ parent: -1, line: null, solids: [
      { kind: "sphere", id: "ball", material: "stone", radius: 0.5, transform: at(0, 0, 0) }, surface(CORNERS, SIDES, true),
    ] }]);
    assert.ok(prepared.success);
    const [cores, trees] = [prepared.value.cores[0], prepared.value.trees[0]];
    assert.ok(cores?.[0] && cores[1] === null && trees?.[0] === null && trees[1]);
  });

  test("a translated partial rule keeps the covered triangles and reports every missing area in order", () => {
    for (const x of [100000, 0, -100000]) {
      const square = (low: number, high: number) => [
        { x: x + low, z: low }, { x: x + high, z: low },
        { x: x + high, z: high }, { x: x + low, z: high },
      ];
      const solid: IAutoMovieRigSolid = {
        kind: "terrain", id: "half", material: "earth",
        ground: {
          kind: "ground", spaceId: "field", surfaceId: "field", key: "field",
          boundary: square(0, 1), holes: [square(0.125, 0.375)], depth: 0.25,
          rule: {
            kind: "graded", extent: { x, z: 0, width: 0.5, depth: 1 },
            relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
            beds: [], tolerance: 0.01,
          },
        },
      };
      const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
      for (const n of [2, 4]) {
        const links: AutoMoviePhysicsClearancePreparing.ILink[] = Array.from(
          { length: n }, (): AutoMoviePhysicsClearancePreparing.ILink => ({ parent: -1, line: null, solids: [solid] }),
        );
        const result = select({ links });
        assert.equal(result.success, false, String(x));
        assert.deepEqual(result.errors.map((error) => error.segments),
          links.map((_, i) => ["links", i, "solids", 0]));
        for (const [i, error] of result.errors.entries()) {
          assert.equal(result.value.faults[i], error.reason);
          assert.ok(result.value.trees[i]?.[0]);
          assert.equal(error.value, 0.5);
        }
      }
    }
  });

  test("a ground that is no plane becomes triangles, and one that its rule covers in part has that part", (): void => {
    const graded = (width: number): readonly AutoMoviePhysicsClearancePreparing.ILink[] => [{ parent: -1, line: null, solids: [{
      kind: "terrain", id: "field", material: "earth", ground: {
        kind: "ground", spaceId: "field", surfaceId: "field", key: "field", holes: [], boundary: [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }],
        rule: { kind: "graded", extent: { x: 0, z: 0, width, depth: 2 }, relief: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 }, beds: [], tolerance: 0.01 },
      },
    }] }];
    const whole = prepare(graded(2));
    assert.ok(whole.success);
    assert.ok(whole.value.trees[0]?.[0] && whole.value.cores[0]?.[0] === null);
    assert.equal(whole.value.balls[3], Infinity);
    const half = prepare(graded(1));
    assert.ok(!half.success);
    assert.match(half.errors[0]?.reason ?? "", /field/);
    assert.equal(half.value.faults[0], half.errors[0]?.reason);
    assert.ok(half.value.trees[0]?.[0]);
  });

  test("a carrier behind what it carries is none, and the link says so", (): void => {
    const { success, value } = prepare([{ parent: 1, line: null, solids: [] }, { parent: -1, line: null, solids: [] }]);
    assert.equal(success, false);
    assert.equal(value.links[0]?.parent, -1);
    assert.deepEqual(value.faults.map((fault) => fault !== null), [true, false]);
  });

  test("a closed surface with a missing side is told and taken as an open one", (): void => {
    assert.equal(prepare(alone(surface(CORNERS, SIDES, true))).success, true);
    const open = prepare(alone(surface(CORNERS, SIDES.slice(0, 9), true)));
    assert.ok(!open.success);
    assert.deepEqual(open.errors[0]?.segments, ["links", 0, "solids", 0]);
    assert.match(open.errors[0]?.reason ?? "", /surface/);
    const stated = prepare(alone(surface(CORNERS, SIDES.slice(0, 9), false)));
    assert.equal(stated.success, true);
    assert.deepEqual([open.value.links, open.value.trees, open.value.balls], [stated.value.links, stated.value.trees, stated.value.balls]);
    // A side that is wound the other way round does not close it either.
    assert.equal(prepare(alone(surface(CORNERS, [...SIDES.slice(0, 9), 1, 3, 2], true))).success, false);
  });

  test("corners that stand at one place are one corner", (): void => {
    // Every triangle brings its own three corners.
    const own: readonly number[] = SIDES.flatMap((corner) => CORNERS.slice(3 * corner, 3 * corner + 3));
    assert.equal(prepare(alone(surface(own, SIDES.map((_, index) => index), true))).success, true);
  });

  test("what is no surface is told, all of it at once, and the solids beside it stay", (): void => {
    const wrong = [surface(CORNERS, [], false), surface(CORNERS, [0, 1], false), surface(CORNERS, [0, 1, 7], false), surface([0, 0, 0, 1, 0, 0, 2, 0, 0], [0, 1, 2], false)];
    const good: IAutoMovieRigSolidMesh = surface(CORNERS, SIDES, true);
    const answer = prepare([{ parent: -1, line: null, solids: [...wrong, good] }]);
    assert.ok(!answer.success);
    assert.equal(answer.errors.length, wrong.length);
    const { value } = prepare(alone(good));
    assert.deepEqual([answer.value.links, answer.value.trees, answer.value.balls], [value.links, value.trees, value.balls]);
    // One triangle with a wrong corner does not take the others away.
    const { value: part } = prepare(alone(surface(CORNERS, [...SIDES.slice(0, 9), 1, 2, 9], false)));
    assert.deepEqual(part.trees, prepare(alone(surface(CORNERS, SIDES.slice(0, 9), false))).value.trees);
  });

  test("a solid of a negative size is refused with a fault of its link, and the one beside it stays", (): void => {
    const badSphere = {
      kind: "sphere" as const,
      id: "bad-ball",
      material: "stone",
      radius: -0.1,
      transform: at(0, 0, 0),
    };
    const badBox = {
      kind: "box" as const,
      id: "bad-box",
      material: "stone",
      halfExtents: { x: 1, y: -1, z: 1 },
      transform: at(0, 0, 0),
    };
    const good: IAutoMovieRigSolidMesh = surface(CORNERS, SIDES, true);
    const result = prepare([{ parent: -1, line: null, solids: [badSphere, badBox, good] }]);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
      ["range", ["links", 0, "solids", 0], "bad-ball"], ["range", ["links", 0, "solids", 1], "bad-box"],
    ]);
    assert.match(result.value.faults[0] ?? "", /bad-ball/);
    const { value: kept } = prepare(alone(good));
    assert.deepEqual([result.value.links[0]?.solids, result.value.balls], [kept.links[0]?.solids, kept.balls]);
  });

  test("bodies that were prepared apart are joined to the bit as if they had been prepared together", (): void => {
    const ball = (radius: number): AutoMoviePhysicsClearancePreparing.ILink["solids"][number] => ({
      kind: "sphere", id: `ball-${radius}`, material: "stone", radius, transform: at(radius, 0, 0),
    });
    // The second body hangs in a chain and has a link with a broken surface beside a sound one.
    const person: readonly AutoMoviePhysicsClearancePreparing.ILink[] = [
      { parent: -1, line: null, solids: [ball(0.5)] }, { parent: 0, line: { x: 0, y: 1, z: 0 }, solids: [ball(0.25)] },
    ];
    const machine: readonly AutoMoviePhysicsClearancePreparing.ILink[] = [
      { parent: -1, line: null, solids: [surface(CORNERS, SIDES, true)] }, { parent: 0, line: null, solids: [] },
      { parent: 1, line: null, solids: [surface(CORNERS, [0, 1, 7], false), ball(0.125)] }, { parent: 1, line: null, solids: [ball(1)] },
    ];
    const post: readonly AutoMoviePhysicsClearancePreparing.ILink[] = [{ parent: -1, line: null, solids: [ball(2)] }];
    for (const bodies of [[], [machine], [person, machine], [machine, person, post, machine]]) {
      const begins: readonly number[] = bodies.map((_, index) => bodies.slice(0, index).flat().length);
      const together = prepare(bodies.flatMap((links, index) =>
        links.map((link) => ({ ...link, parent: link.parent < 0 ? -1 : begins[index]! + link.parent }))));
      assert.deepEqual(AutoMoviePhysicsClearancePreparing.join({ parts: bodies.map((links) => prepare(links).value) }), together.value);
    }
    const { links, faults } = AutoMoviePhysicsClearancePreparing.join({ parts: [person, machine].map((body) => prepare(body).value) });
    assert.deepEqual(links.map(({ parent }) => parent), [-1, 0, -1, 2, 3, 3]);
    assert.deepEqual(faults.map((fault) => fault !== null), [false, false, false, false, true, false]);
  });

  test("joining an edited part and restoring it agrees with fresh combined preparation", () => {
    const left = alone(surface(CORNERS, SIDES, true));
    const right = alone(surface(CORNERS.map((v) => v * 3), SIDES, true));
    const broken = alone(surface(CORNERS, [0, 1, 9], true));
    const parts = [prepare(left).value, prepare(right).value];
    const original = parts[1]!;
    const first = AutoMoviePhysicsClearancePreparing.join({ parts });
    for (const replacement of [broken, right]) {
      parts[1] = replacement === right ? original : prepare(replacement).value;
      const joined = AutoMoviePhysicsClearancePreparing.join({ parts });
      assert.deepEqual(joined, prepare(structuredClone([...left, ...replacement])).value);
      assert.equal(joined.faults[0], null);
      assert.equal(joined.faults[1] === null, replacement === right);
      if (replacement === right) assert.deepEqual(joined, first);
    }
  });

  test("enclosing balls rescale linearly with length units", (): void => {
    const scale: number = 3.5;
    const base = prepare([
      {
        parent: -1,
        line: null,
        solids: [
          { kind: "box", id: "slab", material: "stone", halfExtents: { x: 0.4, y: 0.2, z: 0.3 }, transform: at(0.5, -0.2, 0.7) },
          surface(CORNERS, SIDES, true),
        ],
      },
    ]);
    const scaled = prepare([
      {
        parent: -1,
        line: null,
        solids: [
          {
            kind: "box",
            id: "slab",
            material: "stone",
            halfExtents: { x: 0.4 * scale, y: 0.2 * scale, z: 0.3 * scale },
            transform: at(0.5 * scale, -0.2 * scale, 0.7 * scale),
          },
          surface(CORNERS.map((value) => value * scale), SIDES, true),
        ],
      },
    ]);
    assert.ok(base.success && scaled.success);
    for (let i: number = 0; i < 4; ++i)
      assert.ok(Math.abs(scaled.value.balls[i]! - base.value.balls[i]! * scale) < 1e-11);
  });

  test("skips cross-call retention maps on one-shot prepare, bounds selection cache, and joins without re-reading solids", (): void => {
    const OrigMap = globalThis.Map;
    for (const count of [8, 16]) {
      const solids: AutoMoviePhysicsClearancePreparing.ILink["solids"][number][] = [];
      let transformReads: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const tf = at(i * 0.5, 0, 0);
        solids.push({
          kind: "sphere",
          id: `s-${count}-${i}`,
          material: "stone",
          radius: 0.2,
          get transform() {
            ++transformReads;
            return tf;
          },
        });
      }
      const links: AutoMoviePhysicsClearancePreparing.ILink[] = solids.map((s) => ({
        parent: -1,
        line: null,
        solids: [s],
      }));

      // One-shot prepare allocates at most 1 local deduplication Map (never 4 cross-call retention Maps).
      let oneShotMaps: number = 0;
      (globalThis as { Map: typeof Map }).Map = new Proxy(OrigMap, {
        construct(target, argArray, newTarget) {
          ++oneShotMaps;
          return Reflect.construct(target, argArray, newTarget);
        },
      });
      let oneShot: ReturnType<typeof prepare>;
      try {
        oneShot = prepare(links);
      } finally {
        (globalThis as { Map: typeof Map }).Map = OrigMap;
      }
      assert.ok(oneShot.success);
      assert.ok(oneShotMaps <= 1, `N=${count}: one-shot prepare allocated ${oneShotMaps} Maps`);
      const readsAfterFirst: number = transformReads;
      assert.ok(readsAfterFirst > 0);

      // join() reuses already-prepared parts with 0 solid transform re-reads vs fresh prepare().
      const partA = prepare(links.slice(0, count / 2));
      const partB = prepare(links.slice(count / 2));
      assert.ok(partA.success && partB.success);
      const readsBeforeJoin: number = transformReads;
      const joined = AutoMoviePhysicsClearancePreparing.join({ parts: [partA.value, partB.value] });
      assert.equal(transformReads, readsBeforeJoin, `N=${count}: join must read 0 solid transforms`);
      assert.equal(joined.links.length, count);

      // prepareSelections() skips solid rebuilds on repeated selections vs fresh prepare() control.
      const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
      const firstSel = select({ links });
      assert.ok(firstSel.success);
      const readsAfterSel1: number = transformReads;
      const secondSel = select({ links });
      assert.ok(secondSel.success);
      assert.equal(transformReads, readsAfterSel1, `N=${count}: cached selection must perform 0 rebuilds`);
    }

    // Bounded retention eviction: pushing > 1024 distinct solids evicts the oldest cached entry.
    const bounded = AutoMoviePhysicsClearancePreparing.prepareSelections();
    let firstSolidReads: number = 0;
    const tf0 = at(0, 0, 0);
    const firstSolid: AutoMoviePhysicsClearancePreparing.ILink["solids"][number] = {
      kind: "sphere",
      id: "evict-0",
      material: "stone",
      radius: 0.1,
      get transform() {
        ++firstSolidReads;
        return tf0;
      },
    };
    bounded({ links: [{ parent: -1, line: null, solids: [firstSolid] }] });
    const afterFirst: number = firstSolidReads;
    assert.ok(afterFirst > 0);
    // Repeated immediately -> cached (0 extra reads).
    bounded({ links: [{ parent: -1, line: null, solids: [firstSolid] }] });
    assert.equal(firstSolidReads, afterFirst);
    // Insert 1030 distinct solids to overflow MAX_KNOWN_SOLIDS / MAX_SINGLE_LISTS (1024).
    const flood: AutoMoviePhysicsClearancePreparing.ILink[] = Array.from({ length: 1030 }, (_, i) => ({
      parent: -1,
      line: null,
      solids: [{ kind: "sphere" as const, id: `flood-${i}`, material: "stone", radius: 0.1, transform: at(i, 0, 0) }],
    }));
    bounded({ links: flood });
    // Re-querying firstSolid with a fresh wrapper array proves eviction took place.
    bounded({ links: [{ parent: -1, line: null, solids: [firstSolid] }] });
    assert.ok(firstSolidReads > afterFirst, "selection preparer must evict oldest entries past cap");
  });
});
