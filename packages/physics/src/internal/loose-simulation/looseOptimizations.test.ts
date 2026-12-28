import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import { prepareFrameRule } from "../influence/prepareFrameRule";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseMesh } from "./ILooseMesh";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import { carrySpeeds } from "./carrySpeeds";
import { collectEvents } from "./collectEvents";
import { crossSheet } from "./crossSheet";
import { listContacts } from "./listContacts";
import { placeCuts } from "./placeCuts";
import { prepareSheetFall } from "./prepareSheetFall";
import { readLooseRule } from "./readLooseRule";
import { searchMeshes } from "./searchMeshes";
import { startDivision } from "./startDivision";

function buildGridMesh(nx: number, ny: number): { readonly mesh: ILooseMesh; readonly rest: Float64Array } {
  const count: number = (nx + 1) * (ny + 1);
  const rest: Float64Array = new Float64Array(3 * count);
  for (let y: number = 0; y <= ny; ++y)
    for (let x: number = 0; x <= nx; ++x) {
      const idx: number = y * (nx + 1) + x;
      rest[3 * idx] = x / nx;
      rest[3 * idx + 1] = y / ny;
      rest[3 * idx + 2] = 0;
    }
  const cells: number[] = [];
  for (let y: number = 0; y < ny; ++y)
    for (let x: number = 0; x < nx; ++x) {
      const a: number = y * (nx + 1) + x;
      const b: number = a + 1;
      const c: number = a + (nx + 1);
      const d: number = c + 1;
      cells.push(a, b, d, a, d, c);
    }
  const cellCount: number = cells.length / 3;
  const points: Uint32Array = new Uint32Array(3 * count);
  const weights: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    points[3 * i] = i;
    weights[3 * i] = 1;
  }
  const mesh: ILooseMesh = {
    count,
    cells: Uint32Array.from(cells),
    parents: Uint32Array.from({ length: cellCount }, (_, i) => i),
    points,
    weights,
    sides: [],
    laid: [],
    parted: [],
  };
  return { mesh, rest };
}

function cubeCore(half: number): Separation.ISeparationCore {
  const h: number = half;
  const vertices: Float64Array = Float64Array.of(
    -h, -h, -h,  h, -h, -h,  h,  h, -h, -h,  h, -h,
    -h, -h,  h,  h, -h,  h,  h,  h,  h, -h,  h,  h,
  );
  // 6 outward faces, 4 vertices each (CCW).
  const faces: Float64Array = Float64Array.of(
     0,  0, -1, h,
     0,  0,  1, h,
     0, -1,  0, h,
     0,  1,  0, h,
    -1,  0,  0, h,
     1,  0,  0, h,
  );
  const loops: Uint32Array = Uint32Array.of(
    0, 3, 2, 1,
    4, 5, 6, 7,
    0, 1, 5, 4,
    3, 7, 6, 2,
    0, 4, 7, 3,
    1, 2, 6, 5,
  );
  const starts: Uint32Array = Uint32Array.of(0, 4, 8, 12, 16, 20, 24);
  return { count: 8, vertices, faces, loops, starts, radius: 0 } as unknown as Separation.ISeparationCore;
}

describe("loose-simulation optimization guards (LM4, LC5, LC10, LC11, LC14, LC19)", (): void => {
  test("LM4: searchMeshes caches partners and asks across rebuilds without re-querying crosses", (): void => {
    const rule = readLooseRule([], { body: 0, link: null, loose: 0 }, { body: 0, link: null, loose: 1 }, null, null, 0);
    const rawCrosses: Map<number, ILooseCross> = new Map([
      [0 * 2 + 1, { first: 0, second: 1, near: 0.02, rule }],
    ]);
    let hasCalls: number = 0;
    let valuesCalls: number = 0;
    const crosses: ReadonlyMap<number, ILooseCross> = {
      get size() {
        return rawCrosses.size;
      },
      has(key: number) {
        ++hasCalls;
        return rawCrosses.has(key);
      },
      get(key: number) {
        return rawCrosses.get(key);
      },
      forEach: rawCrosses.forEach.bind(rawCrosses),
      entries: rawCrosses.entries.bind(rawCrosses),
      keys: rawCrosses.keys.bind(rawCrosses),
      values() {
        ++valuesCalls;
        return rawCrosses.values();
      },
      [Symbol.iterator]: rawCrosses[Symbol.iterator].bind(rawCrosses),
    };
    const searchCache: ILooseMeshSpan["searchCache"] = {
      facetTree: null,
      edgeTree: null,
      facetBoxes: new Float64Array(12),
      edgeBoxes: new Float64Array(18),
      pointBoxes: new Float64Array(36),
      matterCount: -1,
      matterFacetIds: [],
      matterFacetTrees: [],
      matterFacetBoxes: [],
      matterFacetWide: [],
      matterEdgeIds: [],
      matterEdgeTrees: [],
      matterEdgeBoxes: [],
      matterEdgeLong: [],
    };
    const fakeCase = {
      meshes: {
        facets: Uint32Array.of(0, 1, 2, 3, 4, 5),
        edges: Uint32Array.of(0, 1, 1, 2, 2, 0, 3, 4, 4, 5, 5, 3),
        points: Uint32Array.of(0, 1, 2, 3, 4, 5),
        joins: null,
      },
      matters: [{}, {}],
      owners: [0, 0, 0, 1, 1, 1],
      cords: [],
      radii: new Float64Array(6).fill(0.01),
    } as unknown as Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii">;
    const places: Float64Array = Float64Array.of(
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      0.1, 0.1, 0.005, 1.1, 0.1, 0.005, 0.1, 1.1, 0.005,
    );

    const first = searchMeshes(fakeCase, { crosses, searchCache }, places, 0.02);
    // O(|crosses|) cold setup iterates declared values once with 0 O(N^2) crosses.has probes.
    assert.equal(hasCalls, 0);
    assert.equal(valuesCalls, 1);
    assert.ok(first.corners.length > 0);
    const second = searchMeshes(fakeCase, { crosses, searchCache }, places, 0.02);
    assert.equal(hasCalls, 0);
    assert.equal(valuesCalls, 1, `expected 0 crosses.values calls on cached rebuild, got ${valuesCalls - 1}`);
    assert.deepEqual(second.corners, first.corners);
    assert.deepEqual(second.edges, first.edges);

    // Regression control (Finding 2): switching crosses Maps on a shared searchCache (as in restLayers)
    // must drop removed pairs and immediately discover newly eligible pairs in both orders.
    const emptyCrosses: ReadonlyMap<number, ILooseCross> = new Map();
    const empty = searchMeshes(fakeCase, { crosses: emptyCrosses, searchCache }, places, 0.02);
    assert.equal(empty.corners.length, 0);
    const otherCrosses: ReadonlyMap<number, ILooseCross> = new Map([
      [1 * 2 + 1, { first: 1, second: 1, near: 0.02, rule }],
    ]);
    const third = searchMeshes(fakeCase, { crosses: otherCrosses, searchCache }, places, 0.02);
    assert.equal(third.corners.length, 0);
    // Re-activating the A-B crosses Map on the same searchCache must immediately rediscover A-B corners.
    const restored = searchMeshes(fakeCase, { crosses, searchCache }, places, 0.02);
    assert.deepEqual(restored.corners, first.corners);
    assert.deepEqual(restored.edges, first.edges);
  });

  test("LC5: listContacts transforms way into local frame once in findFace instead of per face", (): void => {
    const a = cubeCore(0.5);
    const b = cubeCore(0.5);
    const from: Float64Array = Float64Array.of(0, 0.99, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    const rawTo: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    let rotReads: number = 0;
    const to: Float64Array = new Proxy(rawTo, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) {
          const idx: number = Number(prop);
          if (idx >= 3 && idx <= 11) ++rotReads;
        }
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const contacts = listContacts(
      a,
      from,
      b,
      to,
      {
        distance: -0.01,
        exact: true,
        normal: { x: 0, y: -1, z: 0 },
        pointA: { x: 0, y: 0.49, z: 0 },
        pointB: { x: 0, y: 0.5, z: 0 },
      },
      null,
    );
    // Positive control: two aligned stacked cubes produce 4 face corners with depth 0.01.
    assert.equal(contacts.length, 4);
    for (const c of contacts) assert.ok(Math.abs(c.depth - 0.01) < 1e-12);
    // 9 rot reads in findFace (transform way once) + 9 for winning face normal + 4 * 9 for 4 face corners = 54.
    // Without LC5: 6 faces * 9 = 54 in findFace alone + 9 + 36 = 99 rot reads.
    assert.ok(rotReads <= 60, `LC5 rotReads=${rotReads} exceeded local-transform bound 60`);
  });

  test("LC10: placeCuts uses parent and vertex indices instead of scanning all cells", (): void => {
    const { mesh, rest } = buildGridMesh(10, 10);
    const division = startDivision(mesh, rest);
    let fromReads: number = 0;
    const watched = {
      ...division,
      from: new Proxy(division.from, {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++fromReads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      }),
    };
    const cuts = Array.from({ length: 6 }, (_, i) => {
      const cell: number = 2 * i;
      const x: number = i / 10;
      return {
        from: { cell, place: [x + 0.02, 0.01, 0] as const },
        to: { cell, place: [x + 0.08, 0.04, 0] as const },
        second: 0.5,
        statement: i + 1,
      };
    });
    placeCuts(watched, cuts, []);
    const finished = division.finish();
    assert.equal(finished.mesh.sides.length, 6);
    // With cellsOfParent indexing, placeCuts never scans all 200+ entries of division.from (0 scans vs > 2,400).
    assert.ok(fromReads <= 40, `LC10 fromReads=${fromReads} exceeded indexed bound 40`);
  });

  test("LC11: crossSheet prunes distant triangles with a box tree and preserves exact cuts", (): void => {
    const { mesh, rest: rawRest } = buildGridMesh(20, 20);
    // 800 triangles; cut crosses only 3 columns along y = 0.025 in 3 stretches.
    let restReads: number = 0;
    const rest: Float64Array = new Proxy(rawRest, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++restReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const cuts = crossSheet(mesh, rest, {
      type: "cut",
      statement: 7,
      part: { body: 0, link: null, loose: 0 },
      path: Float64Array.of(
        0.01, 0.02, 0,
        0.06, 0.02, 0,
        0.11, 0.02, 0,
        0.14, 0.02, 0,
      ),
      seconds: Float64Array.of(0, 1, 2, 3),
    });
    // Positive control: cut produces contiguous segments across the first 3 columns.
    assert.ok(cuts.length >= 4);
    assert.ok(cuts[0]!.second > 0 && cuts[cuts.length - 1]!.second <= 3);
    // Tree build reads each triangle's 9 coords once (800 * 9 = 7,200); pruned queries touch <= 60 triangles (< 12,000 total).
    // Without BVH pruning: 3 stretches * 800 triangles * 2 endpoints * 9+ coords > 43,200 reads.
    assert.ok(restReads <= 15000, `LC11 restReads=${restReads} exceeded pruned bound 15000`);
  });

  test("LC14: prepareSheetFall deduplicates undirected interior edges", (): void => {
    const { mesh, rest } = buildGridMesh(10, 10);
    const count: number = mesh.count;
    const nodes: Int32Array = Int32Array.from({ length: count }, (_, i) => i);
    const weights: Float64Array = new Float64Array(count).fill(1 / count);
    const check = prepareSheetFall(
      { triangles: mesh.cells, rest },
      nodes,
      weights,
      [],
      [0, -9.81, 0],
    );
    let placeReads: number = 0;
    const places: Float64Array = new Proxy(rest, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++placeReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const speeds: Float64Array = new Float64Array(rest.length);
    const floorBelow: Float64Array = Float64Array.of(-2, -2, -2, 2, -1, 2);
    const floorAside: Float64Array = Float64Array.of(10, -2, -2, 12, -1, 2);
    assert.equal(check(places, speeds, floorBelow, 0.01), false);
    // 10x10 grid has 310 unique undirected edges (vs 600 half-edges): 310 * 6 = 1,860 edge reads + 121 * 3 = 363 mean reads = 2,223.
    // Without deduplication: 600 * 6 + 363 = 3,963 reads.
    assert.ok(placeReads <= 2400, `LC14 placeReads=${placeReads} exceeded deduplicated bound 2400`);
    assert.equal(check(rest, speeds, floorAside, 0.01), true);
  });

  test("LC19: collectEvents groups step touches in linear time instead of O(T^2)", (): void => {
    const solidCount: number = 30;
    const T: number = 2 * solidCount;
    let partReads: number = 0;
    const matterPart = { body: 0, link: null, loose: 0 };
    const solidParts = Array.from({ length: solidCount }, (_, s) => ({ body: 1, link: s, loose: null }));
    const rule = readLooseRule([], matterPart, solidParts[0]!, null, null, 0);
    const touches = Array.from({ length: T }, (_, i) => {
      const s: number = i % solidCount;
      return {
        pair: { item: i, points: [i], solid: s, cord: 0, slot: i, rule },
        depth: 0,
        anchor: [0, 0, 0] as const,
        strikes: false,
        slides: false,
        turns: false,
        normal: [0, 1, 0] as const,
        approach: [0, -1, 0] as const,
        load: {
          statement: -1,
          mover: 0,
          rigid: -1,
          force: [0, 2, 0] as const,
          point: [i * 0.01, 0, 0] as const,
        },
      };
    });
    const fakeCase = {
      matters: [{ part: matterPart }],
      movers: [],
      solids: solidParts.map((part) => ({
        get part() {
          ++partReads;
          return part;
        },
      })),
      rigids: [],
      shifts: [],
      joints: [],
      unlinks: [],
      cords: [],
    } as unknown as ILooseCase;
    const fakeFrame = {
      cuts: [],
      cases: [fakeCase],
      steps: [{
        second: 0.1,
        length: 0.05,
        touches,
        laps: [],
        unlapped: [],
        hits: [],
        strikes: [],
        parted: [],
        dropped: [],
        snapped: [],
        loosened: [],
        freed: [],
        state: {},
      }],
    };
    const res = collectEvents(fakeCase, [fakeFrame as never]);
    // Positive control: 30 distinct solids emit 30 impact events, each with 2 touches * 2 N * 0.05 s = 0.2 N*s.
    assert.equal(res.events.length, solidCount);
    for (const ev of res.events) assert.ok(Math.abs(ev.impulse.y - 0.2) < 1e-12);
    // Linear grouping reads solid.part O(T) times (<= 3 * T = 180); O(T^2) scans read it >= 30 * 60 = 1,800 times.
    assert.ok(partReads <= 3 * T, `LC19 partReads=${partReads} exceeded linear bound ${3 * T}`);
  });

  test("Finding 3: carrySpeeds starts a mover-carried hold aimed at an untied loose part (zero-share target)", (): void => {
    const placeCurve = {
      kind: "place" as const,
      width: 3 as const,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.of(0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    };
    const attCurve = {
      kind: "attitude" as const,
      width: 4 as const,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
    };
    const upright = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const moverEnd = { points: [], weights: [], mover: 0, rigid: -1, shift: -1, own: upright, index: -1 };
    const looseBEnd = { points: [1], weights: [1], mover: -1, rigid: -1, shift: -1, own: null, index: 1 };
    const looseAEnd = { points: [0], weights: [1], mover: -1, rigid: -1, shift: -1, own: null, index: 0 };
    const aimRule = prepareFrameRule({ type: "aimed", axis: { x: 0, y: 0, z: 1 }, upright: null }, [1, 0]);
    const madeEnd = {
      points: [],
      weights: [],
      mover: -1,
      rigid: -1,
      shift: -1,
      own: upright,
      index: -1,
      made: {
        statement: 1,
        rule: aimRule,
        members: [
          { end: moverEnd, weight: 1 },
          { end: looseBEnd, weight: 0 },
        ],
      },
    };
    const fakeCase = {
      report: { tell() {} },
      matters: [
        { first: 0, count: 1 },
        { first: 1, count: 1 },
      ],
      cords: [],
      ties: [],
      holds: [{
        during: { start: 0, end: 10 },
        a: looseAEnd,
        b: madeEnd,
      }],
      joints: [],
      movers: [{ body: 9, link: 0, move: { place: placeCurve, attitude: attCurve } }],
      rigids: [],
      owners: [0, 1],
      rest: Float64Array.of(0, 0, 0, 0, 0, 1),
    } as unknown as ILooseCase;
    const state = {
      places: Float64Array.of(0, 0, 0, 0, 0, 1),
      speeds: Float64Array.of(0, 0, 0, 0, 0, 0),
      rigids: new Float64Array(0),
      lengths: new Float64Array(0),
      parted: new Uint8Array(1),
    } as never;
    const carried = carrySpeeds(fakeCase, state, 0);
    // Loose A is carried by mover 0 (+1 m/s along x) even though the made frame aims at untied loose B (share 0).
    assert.equal(carried.held.has(0), true);
    assert.ok(Math.abs(carried.speeds[0]! - 1) < 1e-12, `expected speed 1, got ${carried.speeds[0]}`);
    assert.equal(carried.held.has(1), false);
  });
});
