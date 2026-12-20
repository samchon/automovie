import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveContactEvents } from "./prepareResolveContactEvents";

const seededValue = AutoMovieGeometryMath.seededValue;

type IWeapon = IAutoMovieResolveContactEvents.IWeapon;
type IBody = IAutoMovieResolveContactEvents.IBody;

/** A 0.1 m sphere weapon at a fixed point, its id and owner reads counted. */
function still(
  id: string,
  owner: string,
  at: IAutoMovieVector3,
  reads: { id: number; owner: number },
): IWeapon {
  return {
    get id(): string {
      ++reads.id;
      return id;
    },
    get owner(): string {
      ++reads.owner;
      return owner;
    },
    radius: 0.1,
    position: () => at,
  };
}

/** A body whose signed distance is a half-space's, `x ≥ wall` when `facing` is 1. */
function wall(
  id: string,
  x: number,
  facing: 1 | -1,
  carried?: string,
): IBody {
  return {
    id,
    distance: (point: IAutoMovieVector3): number => facing * (x - point.x),
    ...(carried === undefined ? {} : { carried: (): string => carried }),
  };
}

/**
 * The fist of `a` moves along +x at 1 m/s from x = -1 into body `b`, the
 * half-space x ≥ 0, which carries `count` still weapons far from `a` and
 * names the last placed of them as the one met.
 */
function mutual(count: number): {
  readonly resolve: (start: number, end: number) => IAutoMovieResolveContactEvents.IEvent[];
  readonly others: { id: number; owner: number };
  readonly named: { id: number; owner: number };
} {
  const others = { id: 0, owner: 0 };
  const named = { id: 0, owner: 0 };
  const carried: string = `b-${String(count - 1).padStart(2, "0")}`;
  const weapons: IWeapon[] = [
    {
      id: "a-fist",
      owner: "a",
      radius: 0.1,
      position: (t: number): IAutoMovieVector3 => ({ x: -1 + t, y: 0, z: 0 }),
    },
    ...Array.from({ length: count }, (_, k: number): IWeapon => {
      const id: string = `b-${String(k).padStart(2, "0")}`;
      return still(id, "b", { x: 5, y: 0, z: 0 }, id === carried ? named : others);
    }),
  ];
  // Body `a` is the half-space x ≤ -10, out of reach of b's still weapons.
  const bodies: IBody[] = [wall("a", -10, -1), wall("b", 0, 1, carried)];
  return { resolve: prepareResolveContactEvents({ weapons, bodies, step: 0.05 }), others, named };
}

describe("prepareResolveContactEvents admission", () => {
  test("reads each weapon id a fixed number of times however many weapons there are", () => {
    function reads(count: number): number {
      let read: number = 0;
      const weapons: IWeapon[] = Array.from(
        { length: count },
        (_, index: number): IWeapon => ({
          get id(): string {
            ++read;
            return `weapon-${index}`;
          },
          owner: "fighter",
          radius: 0.1,
          start: index,
          group: `group-${index % 3}`,
          position: () => ({ x: 0, y: 0, z: 0 }),
        }),
      );
      prepareResolveContactEvents({ weapons, bodies: [], step: 0.1 });
      return read;
    }
    assert.equal(reads(64), 2 * reads(32));
  });

  test("reads no weapon owner while preparing, however many bodies there are", () => {
    function reads(bodies: number): number {
      const counted = { id: 0, owner: 0 };
      prepareResolveContactEvents({
        weapons: Array.from({ length: 8 }, (_, k: number) =>
          still(`w-${k}`, `body-${k % bodies}`, { x: k, y: 0, z: 0 }, counted),
        ),
        bodies: Array.from({ length: bodies }, (_, k: number) => wall(`body-${k}`, 0, 1)),
        step: 0.1,
      });
      return counted.owner;
    }
    assert.deepEqual([reads(1), reads(16)], [0, 0]);
  });

  test("refuses the first repeated id in input order, after earlier weapons' own refusals", () => {
    const weapon = (id: string, patch: Partial<IWeapon> = {}): IWeapon => ({
      id,
      owner: "fighter",
      radius: 0.1,
      position: () => ({ x: 0, y: 0, z: 0 }),
      ...patch,
    });
    const prepare = (weapons: IWeapon[]): unknown =>
      prepareResolveContactEvents({ weapons, bodies: [], step: 0.1 });
    assert.throws(() => prepare([weapon("a"), weapon("b"), weapon("b"), weapon("a")]), {
      message: "Repeated contact weapon b",
    });
    assert.throws(() => prepare([weapon("a"), weapon("b", { start: 1, end: 0 }), weapon("a")]), {
      message: "Contact weapon b has a live span that ends before it begins",
    });
    assert.throws(() => prepare([weapon("a"), weapon("a", { start: 1, end: 0 })]), {
      message: "Repeated contact weapon a",
    });
  });
});

describe("prepareResolveContactEvents body preparation", () => {
  test("prepares each body once and again only after a stop of its own weapon", () => {
    const prepared: Record<string, number> = {};
    function counted(body: IBody): IBody {
      prepared[body.id] = 0;
      return {
        ...body,
        stopped: () => {
          ++prepared[body.id]!;
          return { distance: body.distance };
        },
      };
    }
    // Fist i starts 0.1 i m further back, so the three meet the wall x ≥ 0 in turn.
    const weapons: IWeapon[] = [0, 1, 2].map(
      (i: number): IWeapon => ({
        id: `a${i}-fist`,
        owner: `a${i}`,
        radius: 0.1,
        position: (t: number): IAutoMovieVector3 => ({ x: -1 - 0.1 * i + t, y: 0, z: 0 }),
      }),
    );
    const bodies: IBody[] = [
      ...[0, 1, 2].map((i: number): IBody => counted(wall(`a${i}`, -10, -1))),
      counted(wall("b", 0, 1)),
      counted(wall("far", 50, 1)),
      counted(wall("away", -50, -1)),
    ];
    const events: IAutoMovieResolveContactEvents.IEvent[] = prepareResolveContactEvents({
      weapons,
      bodies,
      step: 0.05,
    })(0, 2);
    assert.deepEqual(
      events.map(({ weapon, against }) => [weapon, against]),
      [["a0-fist", "b"], ["a1-fist", "b"], ["a2-fist", "b"]],
    );
    for (const [i, event] of events.entries())
      assert.ok(Math.abs(event.time - (0.9 + 0.1 * i)) <= 1e-9, `${event.time}`);
    // Four searches would prepare every body four times; only a stop's owner is prepared again.
    assert.deepEqual(prepared, { a0: 2, a1: 2, a2: 2, b: 1, far: 1, away: 1 });
  });
});

describe("prepareResolveContactEvents mutual stops", () => {
  test("stops the named carried weapon at the striker's second without reading the body's other weapons", () => {
    for (const count of [2, 16]) {
      const { resolve, others, named } = mutual(count);
      others.id = 0;
      const events: IAutoMovieResolveContactEvents.IEvent[] = resolve(0, 2);
      // The fist's 0.1 m sphere reaches x = 0 when -1 + t + 0.1 = 0.
      assert.equal(events.length, 2);
      assert.deepEqual(
        events.map(({ weapon, against }) => [weapon, against]),
        [
          ["a-fist", "b"],
          [`b-${String(count - 1).padStart(2, "0")}`, "a"],
        ],
      );
      assert.ok(Math.abs(events[0]!.time - 0.9) <= 1e-9, `${events[0]!.time}`);
      assert.equal(events[1]!.time, events[0]!.time);
      // The lookup by id reads none of the body's other weapons.
      assert.equal(others.id, 0, `count ${count}`);
      assert.ok(named.id >= 1);
    }
  });

  test("refuses a named weapon the met body does not carry, owned elsewhere or absent", () => {
    for (const name of ["a-fist", "missing"]) {
      const resolve = prepareResolveContactEvents({
        weapons: [
          {
            id: "a-fist",
            owner: "a",
            radius: 0.1,
            position: (t: number): IAutoMovieVector3 => ({ x: -1 + t, y: 0, z: 0 }),
          },
        ],
        bodies: [wall("a", -10, -1), wall("b", 0, 1, name)],
        step: 0.05,
      });
      assert.throws(() => resolve(0, 2), { message: `Body b carries no contact weapon ${name}` });
    }
  });
});

describe("prepareResolveContactEvents body frames", () => {
  test("composes a body once a grid second for every weapon and finds the same stops", () => {
    // Two fists 0.25 m apart in depth run into the wall x >= 0 together.
    const weapons: IWeapon[] = [0, 1].map(
      (i: number): IWeapon => ({
        id: `a${i}-fist`,
        owner: `a${i}`,
        radius: 0.1,
        position: (t: number): IAutoMovieVector3 => ({ x: -1 + t, y: 0, z: 0.25 * i }),
      }),
    );
    const owners: IBody[] = [wall("a0", -10, -1), wall("a1", -10, -1)];
    const plain: IAutoMovieResolveContactEvents.IEvent[] = prepareResolveContactEvents({
      weapons,
      bodies: [...owners, wall("b", 0, 1)],
      step: 0.05,
    })(0, 2);
    const seconds: number[] = [];
    let direct: number = 0;
    const framed: IBody = {
      id: "b",
      distance: (point: IAutoMovieVector3): number => {
        ++direct;
        return -point.x;
      },
      at: (t: number) => {
        seconds.push(t);
        return { distance: (point: IAutoMovieVector3): number => -point.x };
      },
    };
    const events: IAutoMovieResolveContactEvents.IEvent[] = prepareResolveContactEvents({
      weapons,
      bodies: [...owners, framed],
      step: 0.05,
    })(0, 2);
    assert.deepEqual(events, plain);
    assert.ok(seconds.length > 0);
    assert.equal(new Set(seconds).size, seconds.length);
    // Off-grid reads (the opening read and the bracket) still ask the body.
    assert.ok(direct > 0);
  });
});

describe("prepareResolveContactEvents swept-bounds broadphase and islands (#4774)", () => {
  interface IGridCounts {
    frames: number;
    reads: number;
    prepares: number;
  }

  /**
   * Build `duos` fighter pairs (`2 * duos` fighters) spaced on a 10 m grid so
   * each pair's swept bounds stay disjoint when `bounded` is true.
   */
  function buildSparseGrid(
    duos: number,
    bounded: boolean,
    staggered: boolean,
  ): {
    readonly weapons: IWeapon[];
    readonly bodies: IBody[];
    readonly counts: IGridCounts;
  } {
    const counts: IGridCounts = { frames: 0, reads: 0, prepares: 0 };
    const weapons: IWeapon[] = [];
    const bodies: IBody[] = [];
    for (let i: number = 0; i < duos; ++i) {
      const cx: number = (i % 15) * 16;
      const cz: number = Math.floor(i / 15) * 16;
      const delay: number = staggered ? (i % 7) * 0.0625 : 0;
      const strikerId: string = `f${String(i).padStart(3, "0")}a`;
      const targetId: string = `f${String(i).padStart(3, "0")}b`;
      const fistId: string = `${strikerId}-fist`;
      const guardId: string = `${targetId}-guard`;

      // Striker sphere body far behind its own punch so only target is hit.
      const ax: number = cx - 4;
      const sphereDistance =
        (sx: number, sz: number) =>
        (point: IAutoMovieVector3): number => {
          ++counts.reads;
          return Math.hypot(point.x - sx, point.y, point.z - sz) - 0.5;
        };
      const sphereBounds = (sx: number, sz: number): IAutoMovieResolveContactEvents.IBounds => ({
        min: { x: sx - 0.5, y: -0.5, z: sz - 0.5 },
        max: { x: sx + 0.5, y: 0.5, z: sz + 0.5 },
      });
      const makeBody = (
        id: string,
        sx: number,
        sz: number,
        carried?: string,
      ): IBody => {
        const dist = sphereDistance(sx, sz);
        const bodyBounds = sphereBounds(sx, sz);
        const base: Omit<IBody, "id" | "stopped"> = {
          distance: dist,
          at: () => {
            ++counts.frames;
            return { distance: dist };
          },
          ...(bounded ? { bounds: () => bodyBounds } : {}),
          ...(carried === undefined ? {} : { carried: () => carried }),
        };
        return {
          id,
          ...base,
          stopped: () => {
            ++counts.prepares;
            return base;
          },
        };
      };

      bodies.push(makeBody(strikerId, ax, cz));
      bodies.push(makeBody(targetId, cx, cz, i % 3 === 0 ? guardId : undefined));
      weapons.push({
        id: fistId,
        owner: strikerId,
        radius: 0.125,
        position: (t: number): IAutoMovieVector3 => ({
          x: cx - 1.53125 - delay + t,
          y: 0,
          z: cz,
        }),
        ...(bounded
          ? {
              bounds: (
                from: number,
                to: number,
              ): IAutoMovieResolveContactEvents.IBounds => ({
                min: { x: cx - 1.65625 - delay + from, y: -0.125, z: cz - 0.125 },
                max: { x: cx - 1.40625 - delay + to, y: 0.125, z: cz + 0.125 },
              }),
            }
          : {}),
      });
      weapons.push({
        id: guardId,
        owner: targetId,
        radius: 0.125,
        position: (): IAutoMovieVector3 => ({ x: cx + 0.5, y: 0, z: cz }),
        ...(bounded
          ? {
              bounds: (): IAutoMovieResolveContactEvents.IBounds => ({
                min: { x: cx + 0.375, y: -0.125, z: cz - 0.125 },
                max: { x: cx + 0.625, y: 0.125, z: cz + 0.125 },
              }),
            }
          : {}),
      });
    }
    return { weapons, bodies, counts };
  }

  test("matches unculled events, ties, mutual stops, and times on duo and ring-of-8", () => {
    for (const duos of [1, 4]) {
      const plain = buildSparseGrid(duos, false, true);
      const bounded = buildSparseGrid(duos, true, true);
      const expected = prepareResolveContactEvents({
        weapons: plain.weapons,
        bodies: plain.bodies,
        step: 0.0625,
      })(0, 2);
      const actual = prepareResolveContactEvents({
        weapons: bounded.weapons,
        bodies: bounded.bodies,
        step: 0.0625,
      })(0, 2);
      assert.deepEqual(
        actual.map(({ weapon, against }) => [weapon, against]),
        expected.map(({ weapon, against }) => [weapon, against]),
      );
      for (let i: number = 0; i < expected.length; ++i)
        assert.ok(
          Math.abs(actual[i]!.time - expected[i]!.time) <= 1e-9,
          `event ${i}: ${actual[i]!.time} vs ${expected[i]!.time}`,
        );
    }
  });

  test("scales frames, pair reads, and body preparations strictly linearly across 2, 8, 100, and 300 fighters", () => {
    const one = buildSparseGrid(1, true, false);
    const oneEvents = prepareResolveContactEvents({
      weapons: one.weapons,
      bodies: one.bodies,
      step: 0.0625,
    })(0, 2);
    assert.equal(oneEvents.length, 2);
    for (const duos of [4, 50, 150]) {
      const grid = buildSparseGrid(duos, true, false);
      const events = prepareResolveContactEvents({
        weapons: grid.weapons,
        bodies: grid.bodies,
        step: 0.0625,
      })(0, 2);
      // Every third duo adds a mutual carried stop; the rest stop the striker alone.
      const mutuals: number = Math.ceil(duos / 3);
      assert.equal(events.length, duos + mutuals);
      // Spatial and temporal broadphase culling stays bounded by linear per-duo work.
      assert.ok(
        grid.counts.frames <= duos * one.counts.frames,
        `duos=${duos} frames ${grid.counts.frames} <= ${duos * one.counts.frames}`,
      );
      assert.ok(
        grid.counts.reads <= duos * one.counts.reads * 2,
        `duos=${duos} reads ${grid.counts.reads} <= ${duos * one.counts.reads * 2}`,
      );
      // Each duo prepares both bodies once on entry plus once per stopped owner.
      assert.equal(grid.counts.prepares, duos * 3 + mutuals, `duos=${duos} prepares`);
    }
  });

  test("culls per-step body composition inside one dense connected island and stays bit-exact", () => {
    // 6 bodies along x = 0, 2, 4, 6, 8, 10: a single weapon sweeps from x = -1
    // across all of them on [0, 12], so all 6 bodies share one island, while at
    // each grid second only the nearest body overlaps the weapon's frame box.
    function run(bounded: boolean): {
      readonly events: IAutoMovieResolveContactEvents.IEvent[];
      readonly frames: number;
      readonly reads: number;
    } {
      let frames: number = 0;
      let reads: number = 0;
      const bodies: IBody[] = [0, 1, 2, 3, 4, 5].map((k: number): IBody => {
        const cx: number = k * 2 + 1;
        const dist = (point: IAutoMovieVector3): number => {
          ++reads;
          return Math.hypot(point.x - cx, point.y, point.z) - 0.25;
        };
        const box: IAutoMovieResolveContactEvents.IBounds = {
          min: { x: cx - 0.25, y: -0.25, z: -0.25 },
          max: { x: cx + 0.25, y: 0.25, z: 0.25 },
        };
        return {
          id: `b${k}`,
          distance: dist,
          at: () => {
            ++frames;
            return { distance: dist };
          },
          ...(bounded ? { bounds: () => box } : {}),
        };
      });
      const weapons: IWeapon[] = [
        {
          id: "sweep-fist",
          owner: "striker",
          radius: 0.1,
          position: (t: number): IAutoMovieVector3 => ({
            x: -1 + 10 * t,
            y: 0,
            z: 0,
          }),
          ...(bounded
            ? {
                bounds: (
                  from: number,
                  to: number,
                ): IAutoMovieResolveContactEvents.IBounds => ({
                  min: { x: -1.1 + 10 * from, y: -0.1, z: -0.1 },
                  max: { x: -0.9 + 10 * to, y: 0.1, z: 0.1 },
                }),
              }
            : {}),
        },
      ];
      const events = prepareResolveContactEvents({
        weapons,
        bodies,
        step: 0.05,
      })(0, 2);
      return { events, frames, reads };
    }
    const plain = run(false);
    const bounded = run(true);
    assert.deepEqual(bounded.events, plain.events);
    assert.ok(bounded.frames < plain.frames, `frames ${bounded.frames} < ${plain.frames}`);
    assert.ok(bounded.reads < plain.reads, `reads ${bounded.reads} < ${plain.reads}`);
  });

  test("executes zero narrowphase distance and frame reads for separated non-overlapping fighters", () => {
    for (const fighters of [8, 64]) {
      let frameReads: number = 0;
      let distanceReads: number = 0;
      const bodies: IBody[] = [];
      const weapons: IWeapon[] = [];
      for (let i: number = 0; i < fighters; ++i) {
        const cx: number = i * 10;
        const box: IAutoMovieResolveContactEvents.IBounds = {
          min: { x: cx - 0.5, y: -0.5, z: -0.5 },
          max: { x: cx + 0.5, y: 0.5, z: 0.5 },
        };
        const dist = (point: IAutoMovieVector3): number => {
          ++distanceReads;
          return Math.hypot(point.x - cx, point.y, point.z) - 0.5;
        };
        bodies.push({
          id: `sep-${i}`,
          distance: dist,
          at: () => {
            ++frameReads;
            return { distance: dist };
          },
          bounds: () => box,
        });
        weapons.push({
          id: `sep-${i}-fist`,
          owner: `sep-${i}`,
          radius: 0.125,
          position: (t: number): IAutoMovieVector3 => ({
            x: cx + 1 + 0.25 * t,
            y: 0,
            z: 0,
          }),
          bounds: (
            from: number,
            to: number,
          ): IAutoMovieResolveContactEvents.IBounds => ({
            min: { x: cx + 0.875 + 0.25 * from, y: -0.125, z: -0.125 },
            max: { x: cx + 1.125 + 0.25 * to, y: 0.125, z: 0.125 },
          }),
        });
      }
      const events = prepareResolveContactEvents({
        weapons,
        bodies,
        step: 0.0625,
      })(0, 2);
      assert.deepEqual(events, []);
      assert.equal(frameReads, 0, `fighters=${fighters} frameReads`);
      assert.equal(distanceReads, 0, `fighters=${fighters} distanceReads`);
    }
  });

  test("matches brute-force all-pairs output on dense and sparse multi-body fighter grids", () => {
    const duration = 1;
    const step = 1 / 60;
    const bodyRadius = 0.25;
    const weaponRadius = 0.08;
    const seed = 307;

    function buildScenario(
      count: number,
      mode: { spacing: number; duoSeparation: number; swing: number; jitter: number },
      bounded: boolean,
    ) {
      const pairCount = Math.max(1, Math.ceil(count / 2));
      const cols = Math.max(2, Math.ceil(Math.sqrt(mode.duoSeparation > 0 ? pairCount : count)));
      const bodies: IBody[] = [];
      const weapons: IWeapon[] = [];
      for (let index = 0; index < count; ++index) {
        let bx: number;
        let bz: number;
        if (mode.duoSeparation > 0) {
          const pair = Math.floor(index / 2);
          const side = index % 2;
          const col = pair % cols;
          const row = Math.floor(pair / cols);
          bx = col * mode.spacing + side * mode.duoSeparation;
          bz = row * mode.spacing;
        } else {
          const col = index % cols;
          const row = Math.floor(index / cols);
          bx = col * mode.spacing + (seededValue(seed, index * 2) - 0.5) * mode.jitter;
          bz = row * mode.spacing + (seededValue(seed, index * 2 + 1) - 0.5) * mode.jitter;
        }
        const by = 1.0;
        const id = `fighter-${index}`;
        const bodyBounds: IAutoMovieResolveContactEvents.IBounds = {
          min: { x: bx - bodyRadius, y: by - bodyRadius, z: bz - bodyRadius },
          max: { x: bx + bodyRadius, y: by + bodyRadius, z: bz + bodyRadius },
        };
        bodies.push({
          id,
          distance: (point: IAutoMovieVector3): number =>
            Math.hypot(point.x - bx, point.y - by, point.z - bz) - bodyRadius,
          speed: () => () => 0,
          ...(bounded ? { bounds: () => bodyBounds } : {}),
        });
        const dir = index % 2 === 0 ? 1 : -1;
        const startX = bx + dir * (bodyRadius + weaponRadius + 0.05);
        const endX = startX + dir * mode.swing;
        const weaponSpeed = Math.abs(endX - startX) / duration;
        weapons.push({
          id: `fist-${index}`,
          owner: id,
          radius: weaponRadius,
          start: 0,
          end: duration,
          position: (t: number): IAutoMovieVector3 => {
            const u = Math.max(0, Math.min(1, t / duration));
            return { x: startX + (endX - startX) * u, y: by, z: bz };
          },
          speed: () => () => weaponSpeed,
          ...(bounded
            ? {
                bounds: (from: number, to: number): IAutoMovieResolveContactEvents.IBounds => {
                  const u0 = Math.max(0, Math.min(1, from / duration));
                  const u1 = Math.max(0, Math.min(1, to / duration));
                  const x0 = startX + (endX - startX) * u0;
                  const x1 = startX + (endX - startX) * u1;
                  return {
                    min: { x: Math.min(x0, x1) - weaponRadius, y: by - weaponRadius, z: bz - weaponRadius },
                    max: { x: Math.max(x0, x1) + weaponRadius, y: by + weaponRadius, z: bz + weaponRadius },
                  };
                },
              }
            : {}),
        });
      }
      return prepareResolveContactEvents({ weapons, bodies, step })(0, duration);
    }

    const cases = [
      { name: "n=8 dense", count: 8, mode: { spacing: 0.85, duoSeparation: 0, swing: 0.75, jitter: 0.08 } },
      { name: "n=24 dense", count: 24, mode: { spacing: 0.85, duoSeparation: 0, swing: 0.75, jitter: 0.08 } },
      { name: "n=100 sparse", count: 100, mode: { spacing: 6.0, duoSeparation: 0.75, swing: 0.75, jitter: 0 } },
      { name: "n=100 dense", count: 100, mode: { spacing: 0.85, duoSeparation: 0, swing: 0.75, jitter: 0.08 } },
    ];
    for (const c of cases) {
      const plain = buildScenario(c.count, c.mode, false);
      const bounded = buildScenario(c.count, c.mode, true);
      assert.deepEqual(bounded, plain, c.name);
    }
  });
});
