import type { IAutoMovieRigSolid, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { missAt } from "../internal/way-search/missAt";
import { prepareWaySearch } from "../internal/way-search/prepareWaySearch";
import { readWay } from "../internal/way-search/readWay";
import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsWaySearch } from "./AutoMoviePhysicsWaySearch";

describe("A way past an obstacle", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const ball = (radius: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent: -1, line: null,
    solids: [{ kind: "sphere", id: "ball", material: "stone", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
  });
  /** Keep each departure between two bounds of its own. */
  const within = (...bounds: readonly (readonly [least: number, most: number])[]): AutoMoviePhysicsWaySearch.Hold => (_second, departures) =>
    bounds.forEach(([least, most], k) => (departures[k] = Math.min(Math.max(departures[k]!, least), most)));
  /** The frames of a picture from the second 0 on. */
  const frames = (end: number): readonly number[] => Array.from({ length: 120 * end + 1 }, (_, k) => k / 120);
  /** A ball of 0.1 goes 4 metres along x in 2 seconds. One of 0.2 stands at `x`. */
  const search = (x: number, most: number): AutoMoviePhysicsWaySearch.IWay => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [ball(0.1), ball(0.2)] });
    assert.ok(prepared.success);
    const found = AutoMoviePhysicsWaySearch.find({
      bodies: prepared.value, seconds: frames(2), stages: [{ until: 2, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }],
      freedoms: [{ cost: 1 }], slack: 0.01,
      pose: (second, [departure = 0], out) => {
        out.set([2 * second - 2, departure, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1]);
        return true;
      },
      lean: (_second, _departures, link, _point, out) => out.set([0, link === 0 ? 1 : 0, 0]),
      hold: within([-most, most]),
    });
    assert.ok(found.success);
    return found.value;
  };

  test("reuses unchanged seconds and restores every cached miss after editing a departure", () => {
    for (const count of [8, 16]) {
      let poses = 0;
      const seconds = Array.from({ length: count + 1 }, (_, i) => i);
      const build = () => prepareWaySearch({
        bodies: prepare([ball(0.1), ball(0.2)]), seconds, slack: 0.01, freedoms: [{ cost: 1 }],
        stages: [{ until: count, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }],
        pose: (_second, departures, out) => {
          ++poses;
          out.set([0, departures[0]!, 0, 0, 0, 0, 1, 0.1, 0, 0, 0, 0, 0, 1]);
          return true;
        },
        lean: () => {}, hold: within([-1, 1]),
      }).search;
      const request = build();
      const keys = seconds.map((second) => ({ second, departures: Float64Array.of(0) }));
      const initial = readWay(request, keys);
      assert.ok(initial);
      assert.equal(initial.length, seconds.length);
      const bySecond = initial.map((miss) => [miss]);
      let scans = 0;
      const tracked = { ...request, get pairs() { ++scans; return request.pairs; } };
      for (const offset of [0, 0.5, 0]) {
        keys[count / 2]!.departures[0] = offset;
        poses = scans = 0;
        const found = readWay(tracked, keys, bySecond);
        assert.equal(poses, offset === 0 ? 0 : 1);
        if (offset === 0) {
          assert.equal(scans, 0);
          assert.deepEqual(found, initial);
        } else {
          assert.ok(scans > 0);
          assert.equal(found?.length, count);
        }
        assert.deepEqual(found, readWay(build(), structuredClone(keys)));
      }
    }
  });

  test("a stage boundary reads only the pairs ending there", (): void => {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [ball(0.1), ball(0.2)] });
    assert.ok(bodies.success);
    for (const count of [32, 64]) {
      const { search } = prepareWaySearch({
        bodies: bodies.value, seconds: [0, count], slack: 0.01, freedoms: [{ cost: 1 }],
        stages: Array.from({ length: count }, (_, k) => ({
          until: k + 1, pairs: k === 2 ? [] : [{ type: "apart" as const, a: 0, b: 1, gap: 0 }],
        })),
        pose: (_second, _departure, out) => {
          out.set([0, 0, 0, 0, 0, 0, 1, 0.1, 0, 0, 0, 0, 0, 1]);
          return true;
        },
        lean: () => {}, hold: within([-1, 1]),
      });
      let reads: number = 0;
      const pairs = search.pairs.map((pair) => ({ ...pair, get after() {
        ++reads;
        return pair.after;
      } }));
      const at = (second: number): number[] => missAt({ ...search, pairs }, second).map(({ index }) => index);
      assert.deepEqual(at(2), [1]);
      assert.deepEqual(at(2.5), []);
      assert.deepEqual(at(count), [count - 2]);
      assert.ok(reads <= 3, String(reads));
    }
  });

  test("it leaves its way by little more than both radii and comes back", (): void => {
    const found = search(0, 0.6);
    assert.equal(found.left, null);
    const [curve] = found.departures;
    assert.ok(curve);
    const value = (second: number): number => {
      let piece = 0;
      while (piece + 2 < curve.times.length && (curve.times[piece + 1] ?? Infinity) <= second) piece += 1;
      const u: number = second - (curve.times[piece] ?? 0);
      const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = curve.coefficients.subarray(4 * piece, 4 * piece + 4);
      return k0 + u * (k1 + u * (k2 + u * k3));
    };
    assert.ok(Math.abs(value(0)) < 1e-12 && Math.abs(value(2)) < 1e-9);
    assert.ok(Math.abs(value(1)) >= 0.3 && Math.abs(value(1)) <= 0.4);
  });

  test("an obstacle that is still touched at the end of the way is told and led around nowhere", (): void => {
    const { departures, left } = search(1.9, 0.6);
    assert.deepEqual(departures, []);
    // The ball runs through its middle at the second 1.95.
    assert.ok(left !== null && Math.abs(left.missing - 0.3) < 1e-6 && Math.abs(left.second - 1.95) < 1e-9);
  });

  test("too little room brings it as far as it goes and tells what is missing", (): void => {
    const { departures, left } = search(0, 0.1);
    assert.ok(departures.length === 1);
    assert.ok(left !== null && Math.abs(left.missing - 0.2) < 1e-6 && left.second === 1);
  });

  type Point = readonly [x: number, y: number, z: number];
  const read = (curves: readonly IAutoMovieStagedCurve[], second: number): readonly number[] => curves.map(({ times, coefficients }) => {
    let piece = 0;
    while (piece + 2 < times.length && (times[piece + 1] ?? Infinity) <= second) piece += 1;
    const u: number = second - (times[piece] ?? 0);
    const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = coefficients.subarray(4 * piece, 4 * piece + 4);
    return k0 + u * (k1 + u * (k2 + u * k3));
  });
  const at = (solid: IAutoMovieRigSolid): AutoMoviePhysicsClearancePreparing.ILink => ({ parent: -1, line: null, solids: [solid] });
  const solid = { id: "thing", material: "stone", transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } };
  const prepare = (links: readonly AutoMoviePhysicsClearancePreparing.ILink[]): AutoMoviePhysicsClearancePreparing.IPrepared => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links });
    assert.ok(prepared.success);
    return prepared.value;
  };
  /** Things that only shift. The first `free.length` of them may leave their way, each along the given axes. */
  const drift = (
    links: readonly AutoMoviePhysicsClearancePreparing.ILink[], ways: readonly ((second: number) => Point)[], free: readonly (readonly { readonly axis: Point; readonly cost: number }[])[],
    more: Partial<AutoMoviePhysicsWaySearch.IProps> = {},
  ): AutoMoviePhysicsWaySearch.IWay => {
    const axes = free.flatMap((list, link) => list.map((one) => ({ ...one, link })));
    const found = AutoMoviePhysicsWaySearch.find({
      bodies: prepare(links), seconds: frames(2), freedoms: axes.map(({ cost }) => ({ cost })), slack: 0.002,
      stages: [{ until: 2, pairs: links.slice(1).map((_, k) => ({ type: "apart", a: 0, b: k + 1, gap: 0 })) }],
      pose: (second, departures, out) => {
        for (const [link, way] of ways.entries()) {
          const place: number[] = [...way(second)];
          for (const [k, { axis, link: owner }] of axes.entries()) if (owner === link) for (const [i, part] of axis.entries()) place[i] = (place[i] ?? 0) + part * (departures[k] ?? 0);
          out.set([...place, 0, 0, 0, 1], 7 * link);
        }
        return true;
      },
      lean: (_second, _departures, link, _point, out) => out.set(axes.flatMap(({ axis, link: owner }) => owner === link ? axis : [0, 0, 0])),
      hold: within(...axes.map(() => [-1, 1] as const)), ...more,
    });
    assert.ok(found.success);
    return found.value;
  };
  const curves = ({ departures, left }: AutoMoviePhysicsWaySearch.IWay): readonly IAutoMovieStagedCurve[] => {
    assert.equal(left, null);
    return departures;
  };
  const X: Point = [1, 0, 0], Y: Point = [0, 1, 0], Z: Point = [0, 0, 1];
  const line = (second: number): Point => [2 * second - 2, 0, 0];

  describe("way search work", () => {
    const check = (positions: readonly number[], refused?: "all" | "side" | "first", limit = Infinity) => {
      const seconds = positions.map((_, index) => index);
      const calls: number[] = [];
      const counts = { attempts: 0, renewals: 0, operations: 0 };
      const props: AutoMoviePhysicsWaySearch.IProps = {
        bodies: prepare([ball(0.1), ball(1)]),
        seconds: [...seconds, 0],
        freedoms: [{ cost: 1 }], slack: 0.01,
        stages: [{ until: seconds.length, pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }] }],
        pose: (second, [departure], out) => {
          calls.push(second);
          if (refused === "all" || (departure !== 0 && (refused === "side" || (refused === "first" && second === 1))))
            return false;
          out.set([positions[second]! + departure!, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
          return true;
        },
        lean: (_second, _departures, link, _point, out) => out.set([link === 0 ? 1 : 0, 0, 0]),
        hold: within([-1, 1]),
      };
      const result = AutoMoviePhysicsWaySearch.find(props, {
        debit(resource, count = 1) {
          if (resource !== "operations" && resource !== "attempts" && resource !== "renewals")
            assert.fail(resource);
          counts[resource] += count;
          if (counts.renewals > limit) {
            assert.deepEqual(calls.slice(seconds.length), [2, 1, 3]);
            throw new Error("held renewal refused");
          }
        },
        reserve: () => assert.fail("unexpected reservation"),
      });
      const measured = calls.splice(0);
      assert.deepEqual(result, AutoMoviePhysicsWaySearch.find(props));
      assert.deepEqual(measured, calls);
      assert.deepEqual(calls.slice(0, seconds.length), seconds);
      assert.equal(result.success, refused !== "all");
      return { ...result.value, counts, extra: calls.slice(seconds.length) };
    };

    test("counts declared poses and active pairs without trying a detour at a fixed endpoint", () => {
      for (const size of [8, 16]) {
        const positions = Array.from({ length: size }, () => 0.5);
        const clear = check(positions);
        assert.deepEqual(clear, {
          departures: [], left: null, extra: [], counts: { attempts: 0, renewals: 0, operations: 2 * size },
        });
        positions[0] = positions[size / 2] = 1.1;
        const blocked = check(positions);
        assert.deepEqual(blocked.counts, clear.counts);
        assert.deepEqual(blocked.extra, []);
        assert.deepEqual(blocked.departures, []);
        assert.equal(blocked.left?.second, 0);
        assert.ok(Math.abs(blocked.left!.missing - 0.2) < 1e-12);
        assert.deepEqual(check(positions, "all").counts, { attempts: 0, renewals: 0, operations: size });
      }
    });

    test("counts a side and one eased attempt, including failures before a pair can be read", () => {
      const positions = [0.5, 0.5, 1.1, 0.5, 0.5];
      const single = check(positions);
      // Five declarations, the side and two changed seconds each read one
      // pair. The original deepest pair supplies the side normal once more.
      assert.deepEqual(single.extra, [2, 1, 3]);
      assert.deepEqual(single.counts, { attempts: 1, renewals: 0, operations: 17 });
      assert.equal(single.left, null);
      assert.ok(Math.abs(read(single.departures, 2)[0]! + 0.21) < 1e-12);
      const side = check(positions, "side");
      assert.deepEqual(side.extra, [2]);
      assert.deepEqual(side.counts, { attempts: 0, renewals: 0, operations: 12 });
      const first = check(positions, "first");
      assert.deepEqual(first.extra, [2, 1]);
      assert.deepEqual(first.counts, { attempts: 1, renewals: 0, operations: 14 });
      assert.deepEqual(side.left, first.left);
      assert.equal(first.left?.second, 2);
    });

    test("charges a held attempt once and stops charging when it loses", () => {
      const positions = [0.5, 1.05, 1.1, 0.5, 0.5];
      assert.throws(() => check(positions, undefined, 0), /held renewal refused/);
      const held = check(positions, undefined, 1);
      assert.deepEqual(held, check(positions));
      assert.deepEqual(held.extra, [2, 1, 3, 1, 3]);
      assert.deepEqual(held.counts, { attempts: 2, renewals: 1, operations: 21 });
      assert.equal(held.left, null);
      assert.ok(Math.abs(read(held.departures, 1)[0]! + 0.21) < 1e-12);
      // A full correction at the first interior second breaches the opposite
      // wall by 0.16 m. Half the correction misses by only 0.055 m.
      const early = check([0.5, -0.85, 1.1, 0.5, 0.5]);
      assert.deepEqual(early.extra, [2, 1, 3, 1]);
      assert.deepEqual(early.counts, { attempts: 2, renewals: 1, operations: 19 });
      assert.equal(early.left?.second, 1);
      assert.ok(Math.abs(early.left!.missing - 0.055) < 1e-12);
      assert.ok(Math.abs(read(early.departures, 1)[0]! + 0.105) < 1e-12);
    });
  });

  test("two freedoms share a departure against their costs, and the cheaper one goes further", (): void => {
    // It stands on the diagonal beside the way, so both directions lead out.
    const [first, second] = curves(drift([ball(0.1), ball(0.2)], [line, () => [0, -0.1, -0.1]], [[{ axis: Y, cost: 1 }, { axis: Z, cost: 4 }]])).map((curve) => read([curve], 1)[0] ?? 0) as [number, number];
    assert.ok(first > 3 * Math.abs(second) && second >= -1e-9);
  });

  test("where the nearer side is closed it takes the other one", (): void => {
    const beside = (room: number): number => read(curves(drift([ball(0.1), ball(0.2)], [line, () => [0, -0.05, 0]], [[{ axis: Y, cost: 1 }]], { hold: within([-1, room]) })), 1)[0] ?? 0;
    assert.ok(Math.abs(beside(1) - 0.25) < 0.05);
    assert.ok(Math.abs(beside(0.1) + 0.35) < 0.05);
  });

  test("two freedoms that share one border go together no further than it lets them", (): void => {
    // Each may go 0.4 m alone, and both together only within a circle of that radius. The obstacle asks for 0.35 m along both.
    const circle: AutoMoviePhysicsWaySearch.Hold = (_second, departures) => {
      const share: number = Math.min(1, 0.4 / Math.hypot(...departures));
      departures.forEach((one, k) => (departures[k] = share * one));
    };
    const { departures } = drift([ball(0.25), ball(0.25)], [line, () => [0, -0.01, -0.01]], [[{ axis: Y, cost: 1 }, { axis: Z, cost: 1 }]], { hold: circle });
    const farthest: number = Math.max(...frames(2).map((second) => Math.hypot(...read(departures, second))));
    assert.ok(departures.length === 2 && Math.abs(farthest - 0.4) < 1e-9, `${farthest} m`);
  });

  test("a thing that crosses the way is passed where it is at each second", (): void => {
    const cross = (second: number): Point => [0, 0.6 * (second - 1), 0];
    const found = drift([ball(0.1), ball(0.2)], [line, cross], [[{ axis: Y, cost: 1 }]]);
    const way = curves(found);
    for (let k = 0; k <= 400; ++k) {
      const [x, y] = line(k / 200), [there, over] = cross(k / 200);
      assert.ok(Math.hypot(x - there, y + (read(way, k / 200)[0] ?? 0) - over) >= 0.3 - 1e-3);
    }
  });

  test("two that meet each give way by half", (): void => {
    const free = [{ axis: Y, cost: 1 }];
    const [first = 0, second = 0] = read(curves(drift([ball(0.1), ball(0.2)], [line, (time) => [2 - 2 * time, -0.02, 0]], [free, free])), 1);
    assert.ok(Math.abs(first + second) < 1e-9 && Math.abs(first - 0.14) < 0.02);
  });

  test("a wall on both sides of the way is passed over", (): void => {
    const wall = at({ ...solid, kind: "box", halfExtents: { x: 0.02, y: 0.2, z: 5 } });
    const [up = 0, side = 0] = read(curves(drift([ball(0.1), wall], [line, () => [0, 0, 0]], [[{ axis: Y, cost: 1 }, { axis: Z, cost: 1 }]])), 1);
    assert.ok(Math.abs(Math.abs(up) - 0.3) < 0.06 && Math.abs(side) < 0.1);
  });

  test("a pair counts until its second alone", (): void => {
    const until = (second: number): AutoMoviePhysicsWaySearch.IWay => drift([ball(0.1), ball(0.2)], [line, () => [0, 0, 0]], [[{ axis: Y, cost: 1 }]],
      { stages: [{ until: second, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }, { until: 2, pairs: [] }] });
    assert.deepEqual(curves(until(0.8)), []);
    assert.ok(read(curves(until(1.2)), 1).every((value) => Math.abs(value) > 0.29));
  });

  /** Goes from rest to rest. */
  const ease = (share: number): number => share ** 2 * share * (10 - 15 * share + 6 * share ** 2);
  /** A finger goes to the far side of a cup on a table and touches it there at the end. */
  const reach = (scale: number, height: number): { readonly found: AutoMoviePhysicsWaySearch.IWay; readonly path: (second: number, way: readonly IAutoMovieStagedCurve[]) => Point } => {
    const start: Point = [-0.4 * scale, height * scale, 0.02 * scale], end: Point = [0.05 * scale, 0.05 * scale, 0];
    const base = (second: number): Point => [0, 1, 2].map((k) => (start[k] ?? 0) + ((end[k] ?? 0) - (start[k] ?? 0)) * ease(second / 2)) as unknown as Point;
    const finger: IAutoMovieRigSolid = { ...solid, kind: "sphere", radius: 0.01 * scale };
    const cup: IAutoMovieRigSolid = { ...solid, kind: "cylinder", radius: 0.04 * scale, halfLength: 0.05 * scale };
    const table: IAutoMovieRigSolid = { ...solid, kind: "box", halfExtents: { x: scale, y: 0.02 * scale, z: scale } };
    const found = drift([at(finger), at(cup), at(table)], [base, () => [0, 0.05 * scale, 0], () => [0, -0.02 * scale, 0]], [[X, Y, Z].map((axis) => ({ axis, cost: 1 }))], {
      slack: 0.002 * scale, hold: within([-scale, scale], [-scale, scale], [-scale, scale]),
      // The prism of a cylinder stands out a little, so the touch is a hair within it.
      stages: [{ until: 2, pairs: [{ type: "apart", a: 0, b: 1, gap: -0.0001 * scale }, { type: "apart", a: 0, b: 2, gap: 0 }] }],
    });
    return { found, path: (second, way) => base(second).map((value, k) => value + (read(way, second)[k] ?? 0)) as unknown as Point };
  };

  test("a finger that has to touch the far side of a cup goes around the cup and not through it", (): void => {
    for (const scale of [1, 100, 0.01])
      for (const height of [0.05, 0.12]) {
        const { found, path } = reach(scale, height);
        const way = curves(found);
        for (let k = 0; k <= 1000; ++k) {
          const [x, y, z] = path(k / 500, way);
          // Above the rim the nearest point is on its edge.
          const side: number = Math.hypot(x, z) - 0.04 * scale, over: number = y - 0.1 * scale;
          // A gap may be missed by the slack, and between two frames by a little more.
          assert.ok((over <= 0 ? side : Math.hypot(Math.max(side, 0), over)) >= 0.0078 * scale);
          assert.ok(y >= 0.0078 * scale);
        }
        const [x, y, z] = path(2, way);
        assert.ok(Math.hypot(x - 0.05 * scale, y - 0.05 * scale, z) < 1e-9 * scale);
      }
  });

  /** Metres from a point in the plane to a box around a middle. */
  const beside = ([x, y]: readonly [number, number], [middleX, middleY, halfX, halfY]: readonly [number, number, number, number]): number =>
    Math.hypot(Math.max(Math.abs(x - middleX) - halfX, 0), Math.max(Math.abs(y - middleY) - halfY, 0));

  test("what would first have to go back out of a pocket is told", (): void => {
    for (const scale of [1, 100]) {
      // The pocket is open to the back. The ball has to get from its inside to the far side of its end.
      const walls = [[0, 0, 0.02, 0.22], [-0.125, 0.2, 0.125, 0.02], [-0.125, -0.2, 0.125, 0.02]].map((wall) => wall.map((length) => length * scale)) as unknown as readonly (readonly [number, number, number, number])[];
      const base = (second: number): Point => [scale * (0.75 * ease(second / 2) - 0.15), 0, 0];
      const { departures, left } = drift(
        [ball(0.1 * scale), ...walls.map(([, , x, y]) => at({ ...solid, kind: "box", halfExtents: { x, y, z: 0.1 * scale } }))],
        [base, ...walls.map(([x, y]) => (): Point => [x, y, 0])], [[{ axis: X, cost: 1 }, { axis: Y, cost: 1 }]],
        { slack: 0.002 * scale, hold: within([-scale, scale], [-scale, scale]) },
      );
      assert.ok(left !== null);
      // What is told is what the way that is given misses at that second.
      const [back = 0, aside = 0] = departures.length === 0 ? [] : read(departures, left.second);
      const near = 0.1 * scale - beside([base(left.second)[0] + back, aside], walls[left.pair]!);
      assert.ok(near > 0 && left.missing >= near - 1e-6 * scale);
    }
  });

  test("a carrier whose two contacts hold gets under a beam within what its limbs reach", (): void => {
    const still2 = (x: number): Point => [x, 0, 0];
    const feet = [still2(-0.15), still2(0.15)];
    const hip = (second: number, [aside = 0, up = 0]: Float64Array): readonly [number, number] => [0.4 * ease(second / 2) - 0.2 + aside, 0.9 + up];
    /** Both limbs have two parts of half a metre. */
    const reached = ([x, y]: readonly [number, number]): boolean => feet.every(([foot]) => Math.hypot(x - foot, y) <= 1);
    const trunk: IAutoMovieRigSolid = { ...solid, kind: "capsule", radius: 0.08, halfLength: 0.25, transform: { position: { x: 0, y: 0.25, z: 0 }, rotation: still } };
    const found = AutoMoviePhysicsWaySearch.find({
      bodies: prepare([at(trunk), ball(0.1)]), seconds: frames(2), stages: [{ until: 2, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }],
      freedoms: [{ cost: 1 }, { cost: 1 }, { cost: 1 }], slack: 0.002,
      pose: (second, departures, out) => {
        const [x, y] = hip(second, departures), lean = departures[2] ?? 0;
        out.set([x, y, 0, 0, 0, Math.sin(lean / 2), Math.cos(lean / 2), 0, 1.36, 0, 0, 0, 0, 1]);
        return reached([x, y]);
      },
      lean: (second, departures, link, point, out) => {
        const [x, y] = hip(second, departures);
        out.set(link === 0 ? [1, 0, 0, 0, 1, 0, y - point.y, point.x - x, 0] : [0, 0, 0, 0, 0, 0, 0, 0, 0]);
      },
      hold: within([-0.5, 0.5], [-0.5, 0.5], [-1, 1]),
    });
    assert.ok(found.success);
    const way = curves(found.value);
    for (let k = 0; k <= 1000; ++k) {
      const departures = Float64Array.from(read(way, k / 500));
      const [x, y] = hip(k / 500, departures), lean = departures[2] ?? 0;
      assert.ok(reached([x, y]));
      // The middle line of the trunk goes half a metre up from the hip.
      const along = Math.min(Math.max(x * Math.sin(lean) + (1.36 - y) * Math.cos(lean), 0), 0.5);
      assert.ok(Math.hypot(x - along * Math.sin(lean), y + along * Math.cos(lean) - 1.36) >= 0.1778);
    }
  });

  test("the same request gives the same bits", (): void => {
    const ask = (): AutoMoviePhysicsWaySearch.IWay => drift([ball(0.1), ball(0.2)], [line, () => [0, 0.03, 0.02]], [[{ axis: Y, cost: 1 }, { axis: Z, cost: 1 }]]);
    assert.deepEqual(ask(), ask());
  });

  test("a wall along the way is passed at its whole length", (): void => {
    const wall = at({ ...solid, kind: "box", halfExtents: { x: 0.8, y: 0.05, z: 5 } });
    const way = curves(drift([ball(0.1), wall], [line, () => [0, -0.02, 0]], [[{ axis: Y, cost: 1 }]]));
    for (let k = 0; k <= 240; ++k)
      assert.ok(beside([line(k / 120)[0], read(way, k / 120)[0] ?? 0], [0, -0.02, 0.8, 0.05]) >= 0.098 - 1e-9);
  });

  test("what goes into a ground and comes back is lifted by its depth", (): void => {
    const ground: IAutoMovieRigSolid = { ...solid, kind: "box", halfExtents: { x: 5, y: 1, z: 5 } };
    const dip = (second: number): Point => [0.1 * second, 0.12 - 0.05 * Math.sin((Math.PI * second) / 2), 0];
    const [up = 0, back = 0] = read(curves(drift([ball(0.1), at(ground)], [dip, () => [0, -1, 0]], [[{ axis: Y, cost: 1 }, { axis: X, cost: 1 }]])), 1);
    assert.ok(Math.abs(up - 0.032) < 1e-6 && Math.abs(back) < 1e-6);
  });

  test("what cannot be asked is told with its place, and the rest is searched", (): void => {
    const refuse = (more: Partial<AutoMoviePhysicsWaySearch.IProps>, segment: string): void => {
      const found = AutoMoviePhysicsWaySearch.find({
        bodies: prepare([ball(0.1), ball(0.2)]), seconds: [0, 0.5, 1], stages: [{ until: 1, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }], freedoms: [{ cost: 1 }], slack: 0.001,
        pose: (_second, _departures, out) => {
          out.set([0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1]);
          return true;
        },
        lean: () => {}, hold: () => {}, ...more,
      });
      assert.ok(!found.success);
      assert.deepEqual(found.errors.map(({ segments: [first] }) => first), [segment]);
      assert.deepEqual(found.value, { departures: [], left: null });
    };
    refuse({ seconds: [1] }, "seconds");
    refuse({ pose: () => false }, "seconds");
    refuse({ freedoms: [{ cost: 0 }] }, "freedoms");
    refuse({ freedoms: [{ cost: -1 }] }, "freedoms");
    refuse({ stages: [{ until: 1, pairs: [{ type: "apart", a: 0, b: 5, gap: 0 }] }] }, "stages");
    refuse({ slack: 0 }, "slack");
    refuse({ slack: -0.001 }, "slack");
  });

  test("#8334: prepareWaySearch poses directly into contiguous declaredPlaces, readWay skips unchanged seconds, and writeDepartures compacts untouched freedoms", (): void => {
    const bodies = prepare([ball(0.1), ball(0.2)]);
    for (const count of [8, 16]) {
      const seconds: readonly number[] = Array.from(
        { length: count + 1 },
        (_, i) => (2 * i) / count,
      );
      let poseCalls: number = 0;
      const found = AutoMoviePhysicsWaySearch.find({
        bodies,
        seconds,
        stages: [{ until: 2, pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }] }],
        freedoms: [{ cost: 1 }, { cost: 1 }, { cost: 1 }],
        slack: 0.01,
        pose: (second, departures, out) => {
          ++poseCalls;
          out.set([
            2 * second - 2,
            departures[0] ?? 0,
            departures[1] ?? 0,
            0, 0, 0, 1,
            0, 0, 0, 0, 0, 0, 1,
          ]);
          return true;
        },
        lean: (_second, _departures, link, _point, out) =>
          out.set(link === 0 ? [0, 1, 0, 0, 0, 1, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0, 0, 0]),
        hold: within([-0.6, 0.6], [-0.6, 0.6], [-0.6, 0.6]),
      });
      assert.equal(found.success, true);
      assert.equal(found.value.left, null);
      assert.equal(found.value.departures.length, 3);
      // Freedom 0 moved around the obstacle; untouched freedoms 1 and 2 store one 2-knot zero piece.
      assert.ok(found.value.departures[0]!.times.length >= 3);
      assert.equal(found.value.departures[1]!.times.length, 2);
      assert.equal(found.value.departures[2]!.times.length, 2);
      assert.deepEqual([...found.value.departures[1]!.coefficients], [0, 0, 0, 0]);
      assert.deepEqual([...found.value.departures[2]!.coefficients], [0, 0, 0, 0]);
      // Pose calls stay strictly linear: initial N+1 declared poses + findSide probes + non-zero attempt seconds
      // (start and end endpoints with zero departure are skipped from pose + missAt via cached declaredMisses).
      assert.ok(
        poseCalls <= 3 * count + 24,
        `expected linear poseCalls <= ${3 * count + 24} at N=${count}, got ${poseCalls}`,
      );
    }
  });
});
