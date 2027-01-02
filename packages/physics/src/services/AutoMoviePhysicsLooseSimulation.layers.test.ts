import type { IAutoMovieResolvedRig, IAutoMovieRigLoose, IAutoMovieRigLooseCord, IAutoMovieRigLooseSheet, IAutoMovieRigMaterial, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IBody = AutoMoviePhysicsLooseSimulation.IBody;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;

describe("Layers, pairs that are drawn shut and cords that are given out", (): void => {
  const always = { start: 0, end: 100 };
  const GRAVITY: number = 9;
  const TOLERANCE: number = 0.001;
  const linen: IAutoMovieRigMaterial = { id: "linen", friction: 0.5, restitution: 0 };
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k] ?? 0, 0, 0])) };
  }
  const stands = { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) };
  const upright = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  /** Loose parts of one body whose root stands at the origin. */
  function body(...loose: readonly IAutoMovieRigLoose[]): IBody {
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [linen], loose },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return { body: 0, loose: loose.map((_, part) => part), shape: [], rig, pieces: { body: 0, interval: always, holder: -1, ...stands, coordinates: [], still: new Float64Array(0) } };
  }
  /** A level square sheet of 0.2 m around the axis of height. */
  function level(id: string, height: number, more: Partial<IAutoMovieRigLooseSheet> = {}): IAutoMovieRigLooseSheet {
    const rest: number[] = [];
    const triangles: number[] = [];
    for (let row: number = 0; row <= 4; ++row) for (let column: number = 0; column <= 4; ++column) rest.push(0.05 * column - 0.1, height, 0.05 * row - 0.1);
    for (let row: number = 0; row < 4; ++row)
      for (let column: number = 0; column < 4; ++column) {
        const a: number = 5 * row + column;
        triangles.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    return { type: "sheet", id, rest: Float64Array.from(rest), triangles: Uint32Array.from(triangles), thickness: 0.002, density: 0.3, stretch: 500, shear: 200, bend: 1e-4, material: "linen", damping: 0.5, fixed: [], ...more };
  }
  function rope(more: Partial<IAutoMovieRigLooseCord> = {}): IAutoMovieRigLooseCord {
    return {
      type: "cord", id: "rope", closed: false, radius: 0.005, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0.9, material: "linen", fixed: [],
      rest: Float64Array.from({ length: 33 }, (_, k) => (k % 3 === 1 ? -(k - 1) / 30 : 0)), ...more,
    };
  }
  function simulate(props: Pick<IProps, "bodies"> & Partial<IProps>): ISimulated {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -GRAVITY, z: 0 },
      tolerance: { distance: TOLERANCE, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.5 }, start: "settled", most: 1e12, ...props,
    });
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  function placeOf({ end }: ISimulated, part: number, point: number): readonly number[] {
    return [...end.find((one) => one.part.loose === part)!.places.subarray(3 * point, 3 * point + 3)];
  }
  const holder = { body: 9, link: 0, solid: null, material: null };
  function linkAt(x: number, y: number, z: number): AutoMoviePhysicsLooseSimulation.IEnd {
    return { type: "link", body: 9, link: 0, at: { ...upright, position: { x, y, z } } };
  }
  function pointOf(point: number, part: number = 0): AutoMoviePhysicsLooseSimulation.IEnd {
    return { type: "points", body: 0, part, points: Uint32Array.of(point), weights: Float64Array.of(1) };
  }
  const EVERY: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);

  test("fitted sheet support closes from motion and releases every particle with the speed of the fit", (): void => {
    const sheet = level("cloth", 0, { damping: 0 });
    const part = { body: 0, link: null, loose: 0 };
    const speeds = sheet.rest.map((_, k) => k % 3 === 1 ? 0.1 : 0);
    const during = { start: 0.02, end: 0.1 };
    const reads: number[] = [];
    const fit: AutoMoviePhysicsLooseSimulation.ISupport = {
      body: 0, part: 0, statement: 21, during, closes: 0.04,
      read: (second, side) => {
        assert.ok(second >= during.start && second <= during.end);
        if (second === during.end) assert.equal(side, "before");
        reads.push(second);
        return sheet.rest.map((value, k) => k % 3 === 1 ? 0.2 * second : value);
      },
    };
    const props = {
      bodies: [body(sheet)], gravity: { x: 0, y: 0, z: 0 }, supports: [fit],
      start: [{ part, places: sheet.rest, speeds, rest: null, memory: new Float64Array(0) }],
    };
    const free = simulate({ ...props, interval: { start: 0, end: 0.12 } });
    assert.ok(reads.includes(during.end));
    assert.equal(free.end.length, 1);
    const atRelease = simulate({ ...props, interval: { start: 0, end: during.end } });
    const count: number = reads.length;
    const resumed = simulate({ ...props, start: atRelease.end, interval: { start: during.end, end: 0.12 } });
    assert.equal(reads.length, count);
    for (let k: number = 1; k < sheet.rest.length; k += 3) {
      near(free.end[0]!.places[k]!, 0.024, TOLERANCE, "released height");
      near(free.end[0]!.speeds[k]!, 0.2, 1e-6, "released speed");
      near(resumed.end[0]!.places[k]!, free.end[0]!.places[k]!, TOLERANCE, "continued height");
      near(resumed.end[0]!.speeds[k]!, free.end[0]!.speeds[k]!, 1e-6, "continued speed");
    }
  });

  test("fitted release marker reproduces the expired support clock without further reads", () => {
    const sheet = level("triangle", 0, {
      rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
      triangles: Uint32Array.of(0, 1, 2),
    });
    const places = sheet.rest.map((x, i) => i % 3 === 2 ? 0.125 : x);
    const bodies = [body(sheet)];
    const gravity = { x: 0, y: 0, z: 0 };
    let reads = 0;
    const fit: AutoMoviePhysicsLooseSimulation.ISupport = {
      body: 0, part: 0, statement: 7, during: { start: 0.25, end: 0.75 }, closes: 0.25,
      read(second) {
        assert.ok(second >= 0.25 && second <= 0.75);
        ++reads;
        return places.slice();
      },
    };
    const start = [{
      part: { body: 0, link: null, loose: 0 }, places, speeds: new Float64Array(9),
      rest: null, memory: new Float64Array(0),
    }];
    const active = (end: number) => simulate({
      bodies, gravity, start, interval: { start: 0.25, end }, supports: [fit],
    });
    const whole = active(1);
    const held = active(0.75);
    const count = reads;
    assert.ok(count > 0);
    const next = { bodies, gravity, start: held.end, interval: { start: 0.75, end: 1 } };
    // The half-open support no longer participates. Only a carried release
    // timestamp identifies this boundary as a known second on continuation.
    const expiredOnly = simulate({ ...next, supports: [fit] });
    const expired = simulate({ ...next, supports: [fit], releasedSupportAt: 0.75 });
    const marked = simulate({ ...next, releasedSupportAt: 0.75 });
    assert.deepEqual(marked.end, whole.end);
    assert.deepEqual(marked, expired);
    assert.equal(marked.end[0]!.memory[4], 0.75);
    const free = simulate(next);
    assert.deepEqual(expiredOnly, free);
    assert.equal(free.end[0]!.memory[4], 0.5);
    assert.deepEqual(free.end[0]!.places, marked.end[0]!.places);
    assert.deepEqual(free.end[0]!.speeds, marked.end[0]!.speeds);
    assert.deepEqual(simulate({ ...next, releasedSupportAt: 0.75 - 2 ** -53 }), free);
    assert.deepEqual(simulate({ ...next, releasedSupportAt: 0.75 + 2 ** -53 }), free);
    assert.deepEqual(simulate({ ...next, supports: [fit], releasedSupportAt: 0.75 - 2 ** -53 }), free);
    assert.deepEqual(simulate({ ...next, releasedSupportAt: 0.75 }), marked);
    assert.equal(reads, count);
  });

  test("fitted sheet support bends one side of a sheet while its opposite edge stays sewn", (): void => {
    const sheet = level("cloth", 0, {
      damping: 0, bend: 0, fixed: [{ link: "root", points: Uint32Array.of(0, 5, 10, 15, 20) }],
    });
    const interval = { start: 0, end: 0.05 };
    const fit: AutoMoviePhysicsLooseSimulation.ISupport = {
      during: interval, body: 0, part: 0, statement: 23,
      read: (second) => {
        const points = sheet.rest.slice();
        for (let k: number = 0; k < points.length; k += 3) {
          const x: number = sheet.rest[k]!;
          if (x <= 0) continue;
          points[k] = x * Math.cos(2 * second);
          points[k + 1] = x * Math.sin(2 * second);
        }
        return points;
      },
    };
    const cloth = simulate({
      bodies: [body(sheet)], interval, supports: [fit], gravity: { x: 0, y: 0, z: 0 },
      start: [{ part: { body: 0, link: null, loose: 0 }, places: sheet.rest, speeds: new Float64Array(75), rest: null, memory: new Float64Array(0) }],
    });
    near(placeOf(cloth, 0, 0)[1]!, 0, TOLERANCE, "sewn edge");
    near(placeOf(cloth, 0, 12)[1]!, 0, TOLERANCE, "fold");
    near(placeOf(cloth, 0, 24)[1]!, 0.1 * Math.sin(0.1), TOLERANCE, "raised edge");
  });

  test("fitted sheet support reports missing particle targets with the statement", (): void => {
    const sheet = level("cloth", 0);
    const interval = { start: 0, end: 0.02 };
    const result = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [body(sheet)], interval, led: [], holds: [], contacts: [], changes: [], laws: [],
      gravity: { x: 0, y: 0, z: 0 }, tolerance: { distance: TOLERANCE, angle: 0.1, time: 0.001 }, most: 1e12,
      start: [{ part: { body: 0, link: null, loose: 0 }, places: sheet.rest, speeds: new Float64Array(75), rest: null, memory: new Float64Array(0) }],
      supports: [{ body: 0, part: 0, statement: 22, during: interval, read: () => null }],
    });
    assert.ok(!result.success);
    assert.equal(result.errors.filter(({ reason }) => reason.includes("no matching fit")).length, 1);
    assert.ok(result.errors.some(({ value }) => Array.isArray(value) && value[0] === 22));
  });

  test("a rope that begins coiled hangs down as long as it is without a strain", (): void => {
    const begin: Float64Array = Float64Array.from({ length: 33 }, (_, k) => (k % 3 === 0 ? (Math.floor(k / 3) % 2) / 10 : 0));
    const { end } = simulate({ bodies: [body(rope({ begin, fixed: [{ link: "root", points: Uint32Array.of(0) }] }))] });
    near(end[0].places[31], -1, 0.005, "height of its lower end");
  });

  test("a sheet that lies on another one follows it, and the lower one goes as without it", (): void => {
    const edge = { fixed: [{ link: "root", points: Uint32Array.of(0, 4, 20, 24) }] };
    const shirt = level("shirt", 0, edge);
    const coat = level("coat", 0.01, { over: ["shirt"] });
    const cape = level("cape", 0.02, { over: ["coat"] });
    const alone = simulate({ bodies: [body(shirt)] });
    const both = simulate({ bodies: [body(shirt, coat)] });
    const lower = both.end[0]!.places;
    const upper = both.end[1]!.places;
    assert.equal(both.end[0]!.part.loose, 0);
    assert.equal(both.end[1]!.part.loose, 1);
    assert.equal(lower.length, 3 * 25);
    assert.equal(upper.length, lower.length);
    assert.deepEqual(lower, alone.end[0]!.places);
    near(upper[3 * 12 + 1]! - lower[3 * 12 + 1]!, 0.002, 0.002, "distance of both");
    for (let k: number = 1; k < lower.length; k += 3)
      assert.ok(upper[k]! - lower[k]! >= 0.002 - TOLERANCE, `signed clearance at point ${(k - 1) / 3}`);

    // A sheet is unchanged by any layer resting on it alone.
    const trio = simulate({ bodies: [body(shirt, coat, cape)] });
    assert.deepEqual(trio.end[0]!.places, alone.end[0]!.places);
    assert.deepEqual(trio.end[1]!.places, upper);
    const reversed = simulate({ bodies: [body(cape, coat, shirt)] });
    assert.deepEqual(reversed.end[2]!.places, alone.end[0]!.places);
    for (let k: number = 0; k < upper.length; ++k) {
      near(reversed.end[1]!.places[k]!, both.end[1]!.places[k]!, 1e-4, `reversed coat coord ${k}`);
      near(reversed.end[0]!.places[k]!, trio.end[2]!.places[k]!, 1e-4, `reversed cape coord ${k}`);
    }
  });

  test("two sheets that a statement lets meet push each other, although one lies on the other", (): void => {
    const edge = { fixed: [{ link: "root", points: Uint32Array.of(0, 4, 20, 24) }] };
    const part = (loose: number): AutoMoviePhysicsLooseSimulation.IPart => ({ body: 0, link: null, loose });
    const heavy = level("sack", 0.01, { over: ["awning"], density: 3 });
    const statement: AutoMoviePhysicsLooseSimulation.IContact = { statement: 1, a: [part(0)], b: [part(1)], during: always, response: { type: "meets" }, resists: null, breaks: null };
    const soft = level("awning", 0, { ...edge, stretch: 20, shear: 8 });
    const [bears, leads]: readonly ISimulated[] = [[statement], []].map((contacts) => simulate({ bodies: [body(soft, heavy)], contacts }));
    assert.ok(placeOf(bears, 0, 12)[1] < placeOf(leads, 0, 12)[1] - TOLERANCE, "the lower one gives way under the load");
  });

  test("a pair that stands apart is drawn together in its time, a seam and a lace alike", (): void => {
    const props: Pick<IProps, "led" | "gravity" | "holds"> = {
      led: [{ ...holder, move: stands }], gravity: { x: 0, y: 0, z: 0 },
      holds: [{ statement: 2, during: { start: 0.1, end: 100 }, a: pointOf(12), b: linkAt(0, 0.05, 0), directions: EVERY, turns: false, breaks: null, closes: 0.4 }],
    };
    const sheet = level("flap", 0, { damping: 0 });
    const state: AutoMoviePhysicsLooseSimulation.IState = { part: { body: 0, link: null, loose: 0 }, places: sheet.rest, speeds: new Float64Array(75), rest: null, memory: new Float64Array(0) };
    const gapAt = (end: number): number => 0.05 - placeOf(simulate({ ...props, bodies: [body(sheet)], start: [state], interval: { start: 0, end } }), 0, 12)[1];
    near(gapAt(0.3), 0.025, TOLERANCE, "half of the time leaves half of the gap");
    near(gapAt(0.55), 0, TOLERANCE, "then it is shut");
    const lace = simulate({ ...props, bodies: [body(rope())], start: "settled", holds: [{ ...props.holds[0], during: always, a: pointOf(0), b: linkAt(0.03, 0, 0) }] });
    near(placeOf(lace, 0, 0)[0], 0.03, TOLERANCE, "what settles first is shut then");
  });

  test.each([0.45, 0.525, 0.6])("a settled grip at %d m leaves both ends of its piece in place", (length) => {
    const rest = Float64Array.of(0, 0, 0, 0, -0.35, 0, 0, -0.7, 0);
    const played = simulate({
      bodies: [body(rope({ rest, stretch: 200, fixed: [{ link: "root", points: Uint32Array.of(0) }] }))],
      gravity: { x: 0, y: 0, z: 0 }, led: [{ ...holder, move: stands }],
      holds: [{
        statement: 3, during: always, directions: EVERY, turns: false, breaks: null,
        a: { type: "along", body: 0, part: 0, at: curve("scalar", [length]) },
        b: linkAt(0, -length, 0),
      }],
    });
    for (const point of [1, 2])
      for (const axis of [0, 1, 2])
        near(placeOf(played, 0, point)[axis]!, rest[3 * point + axis]!, TOLERANCE, `point ${point}, axis ${axis}`);
  });

  test("a rope that is given out hangs lower by its length, and one that is taken up higher", (): void => {
    for (const [from, rate] of [[0.25, 0.4], [0.75, -0.5]]) {
      const { end } = simulate({
        bodies: [body(rope({ damping: 0.99 }))], led: [{ ...holder, move: stands }],
        holds: [{ statement: 3, during: always, a: { type: "along", body: 0, part: 0, at: curve("scalar", [from], [rate]) }, b: linkAt(0, 0, 0), directions: EVERY, turns: false, breaks: null }],
      });
      // What is on the other side of the place hangs beside it.
      near(end[0].places[31], -(1 - from - 0.5 * rate), 0.02, `lower end from ${from}`);
    }
  });

  test("a length beyond the rope holds its end and is told", (): void => {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      bodies: [body(rope())], led: [{ ...holder, move: stands }], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -GRAVITY, z: 0 },
      holds: [{ statement: 3, during: always, a: { type: "along", body: 0, part: 0, at: curve("scalar", [1.5]) }, b: linkAt(0, -1, 0), directions: EVERY, turns: false, breaks: null }],
      tolerance: { distance: TOLERANCE, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.1 }, start: "settled", most: 1e12,
    });
    assert.ok(!read.success);
    near(placeOf(read.value, 0, 10)[1], -1, TOLERANCE, "its end is held");
    assert.ok(read.errors.some(({ kind, reason }) => kind === "range" && reason.includes("1.5 metres")));
  });

  test("a net lets the open share of a stream pass", (): void => {
    const speedOf = (open: number): number => {
      const sheet = level("net", 0, { open, damping: 0 });
      const { end } = simulate({
        bodies: [body(sheet)], gravity: { x: 0, y: 0, z: 0 }, interval: { start: 0, end: 0.02 },
        start: [{ part: { body: 0, link: null, loose: 0 }, places: sheet.rest, speeds: new Float64Array(75), rest: null, memory: new Float64Array(0) }],
        laws: [{ type: "fluid", statement: 4, during: always, size: null, on: [0], bounded: false, density: 1.2, viscosity: 1.8e-5, flow: { x: 0, y: 5, z: 0 }, surface: { type: "moves", move: stands } }],
      });
      return end[0].speeds[3 * 12 + 1];
    };
    const [closed, half] = [0, 0.5].map(speedOf);
    assert.ok(closed > 0.1);
    near(half / closed, 0.5, 0.05, "share of the push");
  });
});
