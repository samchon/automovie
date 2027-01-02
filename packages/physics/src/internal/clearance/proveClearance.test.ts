import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearanceGrounds } from "./IClearanceGrounds";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { boundPartTravel } from "./boundPartTravel";
import { centreDifference } from "./centreDifference";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { cylinderSides } from "./cylinderSides";
import { encloseCylinder } from "./encloseCylinder";
import { prepareClearanceGrounds } from "./prepareClearanceGrounds";
import { prepareClearancePart } from "./prepareClearancePart";
import { proveClearance } from "./proveClearance";
import { readBallDistance } from "./readBallDistance";

interface IWork {
  hulls: number;
  corners: number;
  candidates: number;
  exact: number;
  trees: number;
  nodes: number;
  poses: number[];
}

/** The direct walk keeps every hull for width, bend and separation checks. */
function measuredProof(
  grounds: IClearanceGrounds,
  asked: AutoMoviePhysicsClearanceProof.IAsked,
  direct: boolean,
): readonly [ReturnType<typeof proveClearance>, IWork] {
  const work: IWork = { hulls: 0, corners: 0, candidates: 0, exact: 0, trees: 0, nodes: 0, poses: [] };
  const parts: Map<number, IClearancePart> = new Map();
  const result: ReturnType<typeof proveClearance> = proveClearance({
    ...grounds,
    partOf(link, slack) {
      let part: IClearancePart | undefined = parts.get(link);
      if (part === undefined) {
        const source: IClearancePart = grounds.partOf(link, slack);
        const hull: Float64Array | null = !source.hull ? null : new Proxy(source.hull, {
          get(target, name) {
            // A grown corner has three coordinates and one radius.
            if (typeof name === "string" && Number(name) % 4 === 3) ++work.corners;
            return Reflect.get(target, name, target);
          },
        });
        const { projectionError, ...shape } = source;
        part = {
          ...shape,
          ...(!direct && projectionError !== undefined && { projectionError }),
          get hull() {
            ++work.hulls;
            return hull;
          },
        };
        parts.set(link, part);
      }
      return part;
    },
    workspace() {
      const source: IClearanceWorkspace = grounds.workspace();
      return {
        ...source,
        get held() { ++work.candidates; return source.held; },
        get separation() { ++work.exact; return source.separation; },
        get surfaceTriangles() { ++work.trees; return source.surfaceTriangles; },
        get surfaceBalls() { ++work.nodes; return source.surfaceBalls; },
      };
    },
  }, {
    ...asked,
    place(at, out) {
      work.poses.push(at[0]!);
      asked.place(at, out);
    },
  });
  return [result, work];
}

function rails(count: number, scale: number, axis: 1 | 2): IClearanceGrounds {
  const shape: IAutoMovieRigSolid = {
    kind: "box", id: "rail", material: "wood",
    halfExtents: { x: 5 * scale, y: 0.05 * scale, z: 0.05 * scale },
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const prepared: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepare> =
    AutoMoviePhysicsClearancePreparing.prepare({
      links: Array.from({ length: count + 1 }, () => ({
        parent: -1, line: axis === 1 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 }, solids: [shape],
      })),
    });
  assert.equal(prepared.success, true);
  return prepareClearanceGrounds()(prepared.value);
}

function passage(
  count: number,
  offset: number,
  scale: number = 1,
  axis: 1 | 2 = 1,
  turns: number = 0,
  shift: number = 0,
): AutoMoviePhysicsClearanceProof.IAsked {
  return {
    pairs: Array.from({ length: count }, (_, index): AutoMoviePhysicsClearanceProof.IPair =>
      ({ type: "apart", a: 0, b: index + 1, gap: 0.02 * scale })),
    domain: [{ from: 0, to: 1 }],
    most: 2, resolution: Float64Array.of(1 / 64), slack: 0.001 * scale, until: "whole",
    place(at, out) {
      out.fill(0);
      out[6] = 1;
      out[axis] = shift;
      const half: number = Math.PI * turns * at[0]!;
      for (let link: number = 1; link <= count; ++link) {
        out[7 * link] = 0.1 * scale * at[0]!;
        out[7 * link + axis] = shift + offset * scale;
        out[7 * link + 6 - axis] = AutoMovieGeometryMath.sin(half);
        out[7 * link + 6] = AutoMovieGeometryMath.cos(half);
      }
    },
    vary(from, to, out) {
      out.fill(0);
      const width: number = to[0]! - from[0]!;
      for (let link: number = 1; link <= count; ++link) {
        out[3 * link] = 0.1 * scale * width;
        out[3 * link + 1] = 2 * Math.PI * turns * width;
      }
    },
  };
}

/** Compare each published row and every placement, including the budget cut. */
function compareWalk(
  grounds: IClearanceGrounds,
  asked: AutoMoviePhysicsClearanceProof.IAsked,
): readonly [readonly AutoMoviePhysicsClearanceProof.IAnswer[], IWork, IWork] {
  const [direct, before] = measuredProof(grounds, asked, true);
  const [indexed, after] = measuredProof(grounds, asked, false);
  assert.deepEqual(indexed, direct);
  assert.deepEqual(after.poses, before.poses);
  assert.deepEqual(AutoMoviePhysicsClearanceProof.prove({ ...asked, bodies: grounds.bodies }), direct);
  assert.equal(indexed.success, true);
  return [indexed.value, before, after];
}

test("public rail proofs enclose and collect each immutable shape once across fresh lists", (): void => {
  const roots = vi.spyOn(Math, "sqrt");
  try {
    const single = rails(0, 1, 1).bodies;
    const setup = roots.mock.calls.length;
    assert.ok(setup > 0);
    const counts: number[][] = [];
    for (const count of [8, 16]) {
      const before = roots.mock.calls.length;
      const bodies = rails(count, 1, 1).bodies;
      const built = roots.mock.calls.length - before;
      let reads = 0;
      const cores = bodies.cores.map((row) => row.map((core) => core && ({
        ...core,
        vertices: new Proxy(core.vertices, {
          get(target, key) {
            if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
            return Reflect.get(target, key, target);
          },
        }),
      })));
      const asked = passage(count, 0.5);
      const actual = AutoMoviePhysicsClearanceProof.prove({ ...asked, bodies: { ...bodies, cores } });
      counts.push([built - setup, reads]);
      assert.deepEqual(actual, AutoMoviePhysicsClearanceProof.prove({ ...asked, bodies }));
      assert.ok(actual.success);
      assert.equal(actual.value.length, count);
      for (const [index, row] of actual.value.entries()) {
        assert.equal(row.type, "clear");
        assert.equal(row.pair, index);
        assert.ok(Math.abs(row.least - 0.07) <= Number.EPSILON);
        assert.deepEqual(bodies.balls.slice(4 * index, 4 * index + 4), single.balls);
      }
    }
    // After one box there are no further enclosure lengths. Eight local corners
    // cost three coordinates each. No pair needs an exact convex query.
    assert.deepEqual(counts, [[0, 24], [0, 24]]);
  } finally {
    roots.mockRestore();
  }
});

test.each([8, 16])("reuses the stationary breach search for %i pairs but places both ends", (count) => {
  const ball = {
    kind: "sphere", id: "shell", material: "wood", radius: 0.5,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: Array.from({ length: count + 2 }, (_, i) => ({
      parent: i === 0 ? -1 : 0, line: null, solids: i === 0 ? [] : [ball],
    })),
  });
  assert.ok(prepared.success);
  const grounds = prepareClearanceGrounds()(prepared.value);
  const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
  for (const [shift, exclude] of [[0, false], [8, false], [0, true], [0, false]] as const) {
    const request: AutoMoviePhysicsClearanceProof.IAsked = {
      ...passage(count, 0),
      pairs: Array.from({ length: count }, (_, i) => ({ type: "apart", a: 1, b: i + 2, gap: 0.125 })),
      empty: (from, to) => exclude && from[0] === 1 && to[0] === 1,
      place(at, out) {
        const x = shift * at[0]!;
        for (let i = 0; i < count + 2; ++i)
          out.set([i < 2 ? x : x + 0.5, 0, 0, 0, 0, 0, 1], 7 * i);
      },
      vary(from, to, out) {
        out.fill(0);
        out[0] = shift * (to[0]! - from[0]!);
      },
    };
    const [proof, work] = measuredProof(grounds, request, false);
    assert.ok(proof.success);
    assert.deepEqual(work.poses, [0, 1]);
    assert.equal(work.candidates, count * (shift ? 2 : 1));
    assert.deepEqual(ask(request), proof);
    assert.deepEqual(AutoMoviePhysicsClearanceProof.prove({ ...request, bodies: prepared.value }), proof);
    for (const answer of proof.value) {
      assert.equal(answer.type, "below");
      const { from, to } = answer.spans[0]!.missed;
      assert.ok(from);
      assert.equal(from.at[0], 0);
      assert.equal(from.pointA.x, 0.5);
      assert.equal(from.distance, -0.5);
      if (exclude) assert.equal(to, null);
      else {
        assert.ok(to);
        assert.equal(to.at[0], 1);
        assert.equal(to.pointA.x, shift + 0.5);
        assert.equal(to.pointB.x, shift);
        assert.equal(to.distance, -0.5);
        assert.notEqual(from.pointA, to.pointA);
      }
    }
  }
});

test("swept apart candidates reduce narrow calls only beyond the ball check", (): void => {
  for (const count of [8, 16])
    for (const axis of [1, 2] as const) {
      const scale: number = axis === 1 ? 1 : 1024;
      const grounds: IClearanceGrounds = rails(count, scale, axis);
      const [answers, before, after] = compareWalk(grounds,
        passage(count, 0.5, scale, axis, 0, axis === 1 ? 0 : 1_099_511_627_776));
      assert.equal(answers.length, count);
      for (const [index, answer] of answers.entries()) {
        assert.equal(answer.pair, index);
        assert.equal(answer.type, "clear");
        // Both endpoint queries stop at the requested 0.02 plus 0.1 travel.
        // Half of the travel remains in the published lower bound.
        assert.ok(Math.abs(answer.least / scale - 0.07) <= Number.EPSILON);
      }
      assert.equal(before.candidates, 2 * count);
      assert.equal(before.exact, 2 * count);
      assert.equal(after.candidates, 0);
      assert.equal(after.exact, 0);
      assert.equal(after.hulls, count + 1);
      assert.equal(after.corners, 8 * (count + 1));
      assert.equal(after.nodes + after.trees, 0);
      const [, far, skipped] = compareWalk(grounds, passage(count, 20, scale, axis));
      assert.equal(far.candidates + skipped.candidates + skipped.exact, 0);
      assert.equal(skipped.hulls + skipped.nodes + skipped.trees + skipped.corners, 0);
      // Moving the same links back inside must reach every pair again.
      const [dense, full, close] = compareWalk(grounds, passage(count, 0.05, scale, axis));
      assert.ok(dense.every(({ type }) => type === "below"));
      assert.equal(close.exact, full.exact);
      assert.equal(close.exact, 2 * count);
      assert.equal(close.hulls, 0);
      assert.deepEqual(compareWalk(grounds, passage(count, 0.5, scale, axis))[0], answers);
    }
});

test("swept apart candidates preserve the shared bend search, witnesses and budget", (): void => {
  const grounds: IClearanceGrounds = rails(2, 1, 1);
  for (const turns of [0, 1]) {
    const sweep = passage(2, 0.5, 1, 1, turns);
    const rates: [number, number][] = [];
    const [answers, before, after] = compareWalk(grounds, {
      ...sweep, until: "each", most: 512,
      bend(from, to, out) {
        rates.push([from, to]);
        out.fill(0);
        for (const link of [1, 2]) {
          out[4 * link] = 0.1;
          out[4 * link + 2] = turns * 2 * Math.PI;
        }
      },
    });
    const count: number = rates.length / 3;
    assert.equal(Number.isInteger(count), true);
    assert.deepEqual(rates.slice(count, 2 * count), rates.slice(0, count));
    assert.deepEqual(rates.slice(2 * count), rates.slice(0, count));
    if (turns === 0) {
      assert.ok(answers.every(({ type }) => type === "clear"));
      assert.equal(before.exact, 4);
      assert.equal(after.exact, 0);
    } else {
      assert.ok(count > 0 && after.poses.includes(0.25));
      assert.ok(answers.every(({ type }) => type === "below"));
      assert.ok(answers.every(({ spans }) => spans.some(({ worst }) => worst && worst.distance < 0)));
    }
  }
});

test("swept apart candidates project each shared link once across both transverse directions", (): void => {
  for (const count of [8, 16]) {
    const grounds: IClearanceGrounds = rails(count, 1, 1);
    const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(count, 0.5);
    const [answers, full, kept] = compareWalk(grounds, {
      ...sweep,
      place(at, out) {
        sweep.place(at, out);
        for (let link: number = 2; link <= count; link += 2) {
          out[7 * link + 1] = 0;
          out[7 * link + 2] = -0.5;
        }
      },
    });
    assert.ok(answers.every(({ type }) => type === "clear"));
    assert.equal(full.exact, 2 * count);
    assert.equal(kept.candidates, 0);
    assert.equal(kept.hulls, count + 1);
    assert.equal(kept.corners, 8 * (count + 1));
  }
});

test("swept apart candidates retain intervening turns, first and deepest breaches, and unproven spans", (): void => {
  const grounds: IClearanceGrounds = rails(2, 1, 1);
  // At 0, 1/2 and 1 both rails lie along x. At 1/4 and 3/4 the moving
  // rails lie along y and cut the stationary one.
  const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(2, 0.5, 1, 1, 1);
  const [limited] = compareWalk(grounds, sweep);
  for (const answer of limited) {
    assert.equal(answer.type, "undecided");
    assert.match(answer.reason!, /2 poses/);
    assert.equal(answer.spans.length, 1);
  }
  for (const until of ["first", "whole", "each"] as const) {
    const [answers, , work] = compareWalk(grounds, { ...sweep, most: 512, until });
    assert.ok(work.poses.includes(0.25));
    for (const answer of answers) {
      assert.equal(answer.type, "below");
      assert.ok(answer.spans.some(({ worst }) => worst !== null && worst.distance < 0.019));
      if (until === "first") assert.equal(answer.least, -Infinity);
    }
  }
});

test("swept apart candidates fall through at the travel cutoff and keep containment and closed loops direct", (): void => {
  const grounds: IClearanceGrounds = rails(1, 1, 1);
  for (const offset of [0.12, 0.22 - Number.EPSILON, AutoMovieGeometryMath.adjacentFloat64(0.22, false), 0.22]) {
    const [, before, after] = compareWalk(grounds, passage(1, offset));
    assert.equal(after.exact, before.exact);
    assert.equal(after.candidates, 2);
  }
  compareWalk(grounds, passage(1, AutoMovieGeometryMath.adjacentFloat64(0.22, true)));
  const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(1, 0.5);
  const [, , still] = compareWalk(grounds, { ...sweep, domain: [{ from: 0, to: 0 }] });
  assert.equal(still.exact, 0);
  const [, , inside] = compareWalk(grounds, {
    ...sweep, pairs: [{ type: "inside", a: 0, b: 1, gap: 0 }],
  });
  assert.equal(inside.candidates, 2);
  const ball: AutoMoviePhysicsClearanceProof.IBall = { centre: { x: 0, y: 0, z: 0 }, radius: 0 };
  const loops: number[] = [];
  const [, , closed] = compareWalk(grounds, {
    ...sweep, until: "first",
    closed: [{
      type: "measured", a: 0, b: 1, gap: 0, ballA: ball, ballB: ball,
      read(places) {
        loops.push(places[7]!);
        return 0;
      },
    }],
  });
  assert.deepEqual(closed.poses, [0, 1]);
  // The direct, pruned and public proofs each read both loop ends once.
  assert.deepEqual(loops, [0, 0.1, 0, 0.1, 0, 0.1]);
  assert.equal(closed.candidates, 2);
  assert.equal(closed.exact, 2);
  assert.equal(closed.hulls, 0);
});

test("swept apart candidates respect both travellers, ordinal holes and changes on either side", (): void => {
  const grounds: IClearanceGrounds = rails(2, 1, 1);
  const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(2, 0.5);
  const ask = (moving: number): AutoMoviePhysicsClearanceProof.IAsked => ({
    ...sweep,
    pairs: [
      sweep.pairs[0]!,
      { type: "apart", a: 0, b: 3, gap: 0.02 },
      sweep.pairs[1]!,
      { type: "apart", a: 0, b: 2, gap: -0.01 },
    ],
    place(at, out) {
      sweep.place(at, out);
      out[1] = 0.25 * at[0]!;
      out[7 * moving + 1] = 0.5 - 0.25 * at[0]!;
      out[7 * (3 - moving) + 1] = 1;
    },
    vary(from, to, out) {
      sweep.vary(from, to, out);
      const dt: number = to[0]! - from[0]!;
      out[0] = 0.25 * dt;
      out[3 * moving] = 0.35 * dt;
    },
  });
  for (const moving of [1, 2, 1]) {
    const asked: AutoMoviePhysicsClearanceProof.IAsked = ask(moving);
    const [direct] = measuredProof(grounds, asked, true);
    const [indexed, work] = measuredProof(grounds, asked, false);
    assert.deepEqual(indexed, direct);
    assert.equal(indexed.success, false);
    assert.deepEqual(indexed.errors.map(({ segments }) => segments), [["pairs", 1, "b"]]);
    assert.deepEqual(indexed.value.map(({ pair }) => pair), [0, 1, 2, 3]);
    assert.equal(indexed.value[1]!.type, "untested");
    assert.equal(indexed.value[moving === 1 ? 0 : 2]!.type, "below");
    assert.equal(indexed.value[moving === 1 ? 2 : 0]!.type, "clear");
    // Only the nonnegative request on the still link can be excluded.
    assert.equal(work.candidates, 4);
  }
});

test("swept apart candidates reuse widths without reusing a gap, witness or admission", (): void => {
  const grounds: IClearanceGrounds = rails(1, 1, 1);
  const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(1, 0.5);
  const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = [
    { type: "apart", a: 0, b: 1, gap: 0.02 },
    { type: "apart", a: 1, b: 0, gap: 0.45 },
    { type: "apart", a: 0, b: 1, gap: 0.45 },
    { type: "apart", a: 1, b: 0, gap: 0.02 },
  ];
  for (const order of [pairs, [...pairs].reverse()]) {
    const [answers, full, kept] = compareWalk(grounds, {
      ...sweep, pairs: order, empty: (from, to) => from[0] === 0 && to[0] === 0,
    });
    assert.deepEqual(answers.map(({ type }) => type), ["clear", "below", "below", "clear"]);
    assert.equal(full.candidates, 8);
    assert.equal(kept.candidates, 4);
    assert.equal(kept.hulls, 2);
    assert.equal(kept.corners, 16);
    for (const index of [1, 2]) {
      const witness: AutoMoviePhysicsClearanceProof.ISpan["worst"] = answers[index]!.spans[0]!.worst;
      assert.ok(witness && witness.at[0] === 1);
      assert.ok(Math.abs(witness.distance - 0.4) <= Number.EPSILON);
      assert.equal(witness.normal.y, order[index]!.a === 0 ? 1 : -1);
      assert.equal(answers[index]!.spans[0]!.missed.from, null);
    }
  }
});

test("swept apart candidates cancel overflowing translations in both link orders", (): void => {
  const far: number = Number.MAX_VALUE;
  const shift: number = far / 2;
  const work = createClearanceWorkspace([]);
  const balls = Float64Array.of(far, 0, 0, 0.5, -far, 0, 0, 0.5);
  const places = Float64Array.of(-far, 0, 0, 0, 0, 0, 1, far, 0, 0, 0, 0, 0, 1);
  for (const sign of [-1, 1]) {
    const origin: number = sign * far;
    const offset: number = sign * shift;
    assert.equal(centreDifference(-origin, origin, origin, -origin), 0);
    assert.equal(centreDifference(-origin, origin, offset, -offset), origin);
    assert.equal(centreDifference(-offset, offset, origin, -origin), -origin);
    assert.equal(centreDifference(-origin, offset, origin, 0), offset);
    const a = sign === 1 ? 0 : 1;
    const b = 1 - a;
    assert.equal(readBallDistance("apart", balls, a, b, places, 7 * a, 7 * b, work, work.trial), -1);
    assert.equal(work.trial.pointA.x, 0);
    assert.equal(work.trial.pointB.x, 0);
  }
});

test("swept apart candidates preserve a half-metre overlap below a common translation tick", (): void => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [0.75, 1.25].map((x): AutoMoviePhysicsClearancePreparing.ILink => ({
      parent: -1, line: null, solids: [{
        id: "tip", kind: "sphere", radius: 0.5, material: "wood",
        transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    })),
  });
  assert.equal(prepared.success, true);
  const grounds = prepareClearanceGrounds()(prepared.value);
  for (const shift of [0, Number.MAX_SAFE_INTEGER + 1]) for (const a of [0, 1]) {
    const places = Float64Array.of(shift, 0, 0, 0, 0, 0, 1, shift, 0, 0, 0, 0, 0, 1);
    const pairs = [{ type: "apart", a, b: 1 - a, gap: 0.02 }] as const;
    const props: AutoMoviePhysicsClearanceReading.IProps = { bodies: prepared.value, pairs, places };
    // The unbounded query bypasses both enclosing-ball tests.
    const direct = AutoMoviePhysicsClearanceReading.read(props);
    assert.equal(direct.success, true);
    assert.equal(direct.value[0]!.distance, -0.5);
    assert.equal(direct.value[0]!.normal.x, a === 0 ? 1 : -1);
    assert.deepEqual(AutoMoviePhysicsClearanceReading.read({ ...props, near: 0 }), direct);
    const [answers, before, after] = compareWalk(grounds, {
      ...passage(1, 0), pairs, domain: [{ from: 0, to: 0 }],
      place: (_, out) => out.set(places),
      vary: (_, __, out) => { out.fill(0); },
    });
    assert.equal(before.exact, 1);
    assert.equal(after.exact, 1);
    assert.equal(answers[0]!.type, "below");
    const hit = answers[0]!.spans[0]!.worst;
    assert.ok(hit && hit.distance === -0.5 && hit.normal.x === (a === 0 ? 1 : -1));
  }
});

test("swept apart candidates cover all rounded ends of compound links", (): void => {
  const caps = (side: number, y: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent: -1, line: null,
    solids: [0, y].map((offset, index): IAutoMovieRigSolid => ({
      id: String(index), material: "wood", kind: "capsule", halfLength: 2, radius: 0.125,
      transform: {
        position: { x: 0, y: side * offset, z: 0 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    })),
  });
  const prepare: ReturnType<typeof prepareClearanceGrounds> = prepareClearanceGrounds();
  const passageOfTwo: AutoMoviePhysicsClearanceProof.IAsked = passage(1, 1);
  for (const offset of [0.25, 0.4, 0.25]) {
    const { value, success } = AutoMoviePhysicsClearancePreparing.prepare({
      links: [caps(1, offset), caps(-1, offset)],
    });
    assert.equal(success, true);
    const [answers, before, after] = compareWalk(prepare(value), passageOfTwo);
    assert.equal(answers[0]!.type, offset === 0.25 ? "clear" : "below");
    assert.equal(before.candidates, 2);
    assert.equal(after.candidates, offset === 0.25 ? 0 : 2);
    if (offset === 0.4) assert.ok(answers[0]!.spans.some(({ worst }) => worst !== null && worst.distance < 0));
  }
});

test("swept apart candidates retain the original decision for a tilted near miss and a single pose", (): void => {
  const grounds: IClearanceGrounds = rails(1, 1, 1);
  const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(1, 0.5);
  const [, , exhausted] = compareWalk(grounds, { ...sweep, most: 1 });
  assert.deepEqual(exhausted.poses, [0]);
  assert.equal(exhausted.candidates, 0);
  const half: number = 0.035;
  const [tilted, before, after] = compareWalk(grounds, {
    ...sweep,
    domain: [{ from: 0, to: 0 }],
    place(at, out) {
      sweep.place(at, out);
      out[12] = AutoMovieGeometryMath.sin(half);
      out[13] = AutoMovieGeometryMath.cos(half);
    },
  });
  // The rotated half height is below 5 * 0.07 + 0.05 m. Together
  // with the other half height this still leaves over the requested gap.
  assert.equal(tilted[0]!.type, "clear");
  assert.equal(after.exact, 1);
  assert.equal(before.exact, 1);
  assert.equal(after.hulls, 0);
});

test("swept apart candidates preserve exact readings and admission when the pose is excluded", (): void => {
  const grounds: IClearanceGrounds = rails(1, 1, 1);
  const sweep: AutoMoviePhysicsClearanceProof.IAsked = passage(1, 0.5);
  const ball: AutoMoviePhysicsClearanceProof.IBall = { centre: { x: 0, y: 0, z: 0 }, radius: 5.1 };
  let reads: number = 0;
  const measured: AutoMoviePhysicsClearanceProof.IMeasured = {
    type: "measured", a: 0, b: 1, gap: 0.02, ballA: ball, ballB: ball,
    read(places) {
      ++reads;
      return places[8]! - places[1]! - 0.1;
    },
  };
  const [answers, , work] = compareWalk(grounds, { ...sweep, pairs: [...sweep.pairs, measured] });
  // Direct, indexed and the public service each read both endpoints.
  assert.equal(reads, 6);
  assert.equal(work.candidates, 0);
  assert.ok(Math.abs(answers[1]!.least - 0.35) < Number.EPSILON);
  assert.ok(answers[1]!.least > answers[0]!.least);
  const [excluded] = compareWalk(grounds, { ...sweep, empty: () => true });
  assert.equal(excluded[0]!.type, "undecided");
  assert.match(excluded[0]!.reason!, /No pose of the domain is admitted/);
});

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

  test("rejects negative slide bounds and +Infinity measured reads in both time and box, preserves valid neighbors, and bounds 1e308", (): void => {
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
    assert.ok(
      infTravel.value[1]!.least >= -1e308 && infTravel.value[1]!.least <= 1e308,
      `least=${infTravel.value[1]!.least}`,
    );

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

  test("preserves every unresolved one-dimensional interval when rotation bounds are unavailable", (): void => {
    const offAxis = { centre: { x: 0.5, y: 0, z: 0 }, radius: 0 } as const;
    const bodies = makeBodies(4);
    const places = stationaryPlaces(4);
    const run = (
      turn: (from: number, to: number) => number,
      until: "whole" | "each" = "whole",
    ) => {
      let poses: number = 0;
      const result = AutoMoviePhysicsClearanceProof.prove({
        bodies,
        pairs: [
          { type: "measured", a: 0, b: 1, gap: 0, ballA: offAxis, ballB: ball, read: () => 0.5 },
          { type: "measured", a: 2, b: 3, gap: 0, ballA: ball, ballB: ball, read: () => 0.5 },
        ],
        domain: [{ from: 0, to: 1 }],
        resolution: Float64Array.of(0.25),
        slack: 0.01,
        until,
        most: 64,
        place: (_at, out) => { ++poses; out.set(places); },
        vary: (from, to, out) => {
          out.fill(0);
          out[1] = turn(from[0]!, to[0]!);
        },
      });
      assert.equal(result.success, true);
      return { answer: result.value, poses };
    };
    // Unbounded rotation throughout: every resolution leaf is retained in order,
    // while a neighboring pair with zero travel remains clear.
    const all = run(() => Infinity);
    const [unbound, finite] = all.answer;
    assert.equal(unbound.type, "untested");
    assert.equal(unbound.reason, "No bound of the motion of these two links exists.");
    assert.equal(unbound.least, -Infinity);
    assert.deepEqual(unbound.spans.map(({ from, to }) => [from[0], to[0]]), [
      [0, 0.25], [0.25, 0.5], [0.5, 0.75], [0.75, 1],
    ]);
    assert.ok(unbound.spans.every(({ least, worst, missed }) =>
      least === -Infinity && worst === null && missed.from === null && missed.to === null));
    assert.equal(finite.type, "clear");
    assert.deepEqual(finite.spans, []);
    // Infinite only across one subinterval: only that interval is unresolved,
    // and its neighbors are still proven clear.
    const part = run((from, to) => (from < 0.5 && to > 0.25 ? Infinity : 0));
    assert.deepEqual(part.answer[0]!.spans.map(({ from, to }) => [from[0], to[0]]), [[0.25, 0.5]]);
    assert.equal(part.answer[0]!.type, "untested");
    assert.equal(part.answer[1]!.type, "clear");
    // A coarse infinite bound that becomes finite on subdivision must refine to clear.
    const coarse = run((from, to) => (to - from > 0.25 ? Infinity : 0));
    assert.equal(coarse.answer[0]!.type, "clear");
    assert.deepEqual(coarse.answer[0]!.spans, []);
    assert.ok(coarse.poses > 2, `coarse infinite bound must refine (poses=${coarse.poses})`);
    // First-hit stopping and both sides of a cut preserve the unproved span.
    const first = run((from, to) => (from < 0.75 && to > 0.5 ? Infinity : 0), "each");
    assert.equal(first.answer[0]!.type, "untested");
    assert.deepEqual(first.answer[0]!.spans.map(({ from, to }) => [from[0], to[0]]), [[0.5, 0.75]]);
  });

  test("a parameter range whose width overflows is untested, and half of it is proven", (): void => {
    const places = stationaryPlaces(2);
    const ask = (from: number) =>
      AutoMoviePhysicsClearanceProof.prove({
        bodies: makeBodies(2),
        pairs: [{ type: "measured", a: 0, b: 1, gap: 0, ballA: ball, ballB: ball, read: () => 0.2 }],
        domain: [{ from, to: 1e308 }],
        resolution: Float64Array.of(0.1),
        slack: 0.01,
        until: "whole",
        most: 64,
        place: (_at, out) => { out.set(places); },
        vary: (_from, _to, out) => { out.fill(0); },
      });
    assert.equal(ask(-1e308).value[0]!.type, "untested");
    assert.equal(ask(0).value[0]!.type, "clear");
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

  test("containment preserves exact margin and witness under a large common trial translation", (): void => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [{
            id: "inner",
            kind: "box",
            material: "wood",
            halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        },
        {
          parent: -1,
          line: null,
          solids: [{
            id: "outer",
            kind: "box",
            material: "wood",
            halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          }],
        },
      ],
    });
    assert.equal(prepared.success, true);
    const pair: AutoMoviePhysicsClearanceProof.IPair = { type: "inside", a: 0, b: 1, gap: 0.35 };
    for (const shift of [0, 1_099_511_627_776, Number.MAX_SAFE_INTEGER + 1]) {
      const places = Float64Array.of(
        shift, shift, shift, 0, 0, 0, 1,
        shift, shift, shift, 0, 0, 0, 1,
      );
      // Inner box of half-extent 0.2 inside outer box of half-extent 0.5 leaves exact 0.3 m margin
      // (below the requested 0.35 m gap), even when 0.2 is below a world-space ULP at 2^53.
      const read = AutoMoviePhysicsClearanceReading.read({
        bodies: prepared.value,
        pairs: [pair],
        places,
      });
      assert.equal(read.success, true);
      assert.ok(
        Math.abs(read.value[0]!.distance - 0.3) <= 1e-12,
        `shift=${shift}: read distance ${read.value[0]!.distance} expected 0.3`,
      );
      const proof = AutoMoviePhysicsClearanceProof.prove({
        bodies: prepared.value,
        pairs: [pair],
        domain: [{ from: 0, to: 0 }],
        resolution: Float64Array.of(0.1),
        slack: 0.001,
        until: "whole",
        most: 16,
        place: (_at, out) => { out.set(places); },
        vary: (_f, _t, out) => { out.fill(0); },
      });
      assert.equal(proof.success, true);
      assert.equal(proof.value[0]!.type, "below", `shift=${shift}: expected below containment breach`);
      assert.ok(
        Math.abs(proof.value[0]!.least - 0.3) <= 1e-12,
        `shift=${shift}: proof least ${proof.value[0]!.least} expected 0.3`,
      );
      assert.ok(
        proof.value[0]!.spans[0]!.worst !== null &&
        Math.abs(proof.value[0]!.spans[0]!.worst.distance - 0.3) <= 1e-12,
        `shift=${shift}: witness distance expected 0.3`,
      );
    }
  });

  test("cylinder enclosure avoids overhang cancellation and strictly encloses the cylinder across scales", (): void => {
    for (const radius of [1 / 256, 1, 256]) {
      const cylinder: IAutoMovieRigSolid = {
        id: "cyl",
        kind: "cylinder",
        material: "wood",
        radius,
        halfLength: radius,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      };
      const prepared = AutoMoviePhysicsClearancePreparing.prepare({
        links: [{ parent: -1, line: null, solids: [cylinder] }],
      });
      assert.equal(prepared.success, true);
      // 1. Check strict enclosure and certified overhang for prepared and refined prisms.
      for (const slack of [8 * 1e-4 * radius, 8 * 1.2433480066080907e-5 * radius]) {
        const part = prepareClearancePart(prepared.value, 0, slack);
        const solid = part.solids[0]!;
        assert.equal(solid.type, "convex");
        const verts = solid.corners.vertices;
        const sides: number = solid.corners.count / 2;
        const exactLowerOverhang: number = radius * ((Math.PI / sides) * (Math.PI / sides) / 2);
        assert.ok(
          solid.spread >= exactLowerOverhang,
          `radius=${radius}, sides=${sides}: spread ${solid.spread} < exact lower bound ${exactLowerOverhang}`,
        );
        for (let i: number = 0; i < sides; ++i) {
          const aIdx: number = 3 * (2 * i);
          const bIdx: number = 3 * (2 * ((i + 1) % sides));
          const vx: number = verts[aIdx]!;
          const vz: number = verts[aIdx + 2]!;
          const vr: number = AutoMovieGeometryMath.hypot(vx, vz);
          assert.ok(
            vr - radius <= solid.spread + 2 * Number.EPSILON * radius,
            `radius=${radius}, sides=${sides}: vertex overhang ${vr - radius} > spread ${solid.spread}`,
          );
          const mx: number = 0.5 * (vx + verts[bIdx]!);
          const mz: number = 0.5 * (vz + verts[bIdx + 2]!);
          const mr: number = AutoMovieGeometryMath.hypot(mx, mz);
          assert.ok(
            mr >= radius - 2 * Number.EPSILON * radius,
            `radius=${radius}, sides=${sides}: face midpoint ${mr} < radius ${radius}`,
          );
        }
      }
      // 2. Verify encloseCylinder midpoint distance is >= radius for n = 64 and n = 630.
      for (const sides of [64, 630]) {
        const core = encloseCylinder(cylinder, sides);
        const vx0: number = core.vertices[0]!;
        const vz0: number = core.vertices[2]!;
        const vx1: number = core.vertices[6]!;
        const vz1: number = core.vertices[8]!;
        const midR: number = AutoMovieGeometryMath.hypot(0.5 * (vx0 + vx1), 0.5 * (vz0 + vz1));
        assert.ok(midR >= radius, `radius=${radius}, sides=${sides}: midpoint ${midR} undercut radius ${radius}`);
      }
    }
    // 3. Verify cylinderSides terminates cleanly on a non-decreasing floor (spread <= 0).
    let calls: number = 0;
    const floored = cylinderSides(1, 0, (n) => {
      ++calls;
      return Math.max(1e-12, 1 / (n * n));
    });
    assert.ok(calls <= 3, `cylinderSides must terminate when excess stops decreasing (calls=${calls})`);
    assert.equal(floored.excess, 1e-12);
  });

  test("W12: proveOverTime caches turnsInItself across halvings for domain-static chains and re-evaluates when an intermediate link bends", (): void => {
    const cylinder: IAutoMovieRigSolid = {
      id: "cyl",
      kind: "cylinder",
      material: "wood",
      radius: 0.25,
      halfLength: 0.5,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const sphere: IAutoMovieRigSolid = {
      id: "ball",
      kind: "sphere",
      material: "wood",
      radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const axisY = { x: 0, y: 1, z: 0 };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: axisY, solids: [] },
        { parent: 0, line: null, solids: [cylinder] },
        { parent: -1, line: null, solids: [sphere] },
      ],
    });
    assert.equal(prepared.success, true);
    let lineReads: number = 0;
    const rawLink0 = prepared.value.links[0]!;
    const countedPrepared = {
      ...prepared.value,
      links: [
        {
          ...rawLink0,
          get line() {
            ++lineReads;
            return axisY;
          },
        },
        prepared.value.links[1]!,
        prepared.value.links[2]!,
      ],
    };
    const grounds = prepareClearanceGrounds()(countedPrepared);
    // Link 0 spins about Y (2 rad/s), link 1 is fixed to link 0 (static across domain),
    // link 2 translates along X from 1.0 to 0.40 (distance 0.05 > gap 0.02) forcing halvings.
    lineReads = 0;
    let poses: number = 0;
    const staticProof = proveClearance(grounds, {
      pairs: [{ type: "apart", a: 1, b: 2, gap: 0.02 }],
      closed: [],
      domain: [{ from: 0, to: 1 }],
      resolution: Float64Array.of(0.01),
      slack: 0.001,
      until: "first",
      most: 100,
      place(at, out) {
        ++poses;
        const t: number = at[0]!;
        const half: number = t; // theta = 2*t
        const sy: number = AutoMovieGeometryMath.sin(half);
        const cy: number = AutoMovieGeometryMath.cos(half);
        // link 0 and link 1 share origin and Y-rotation
        out.set([0, 0, 0, 0, sy, 0, cy], 0);
        out.set([0, 0, 0, 0, sy, 0, cy], 7);
        // link 2 dips toward x=0.40 at t=0.5 from x=0.70 at endpoints, forcing multiple halvings
        const u: number = 2 * t - 1;
        out.set([0.40 + 0.30 * u * u, 0, 0, 0, 0, 0, 1], 14);
      },
      vary(from, to, out) {
        const dt: number = to[0]! - from[0]!;
        out.fill(0);
        out[1] = 2 * dt; // link 0 turns
        out[6] = 1.5 * dt; // link 2 slides
      },
    });
    assert.equal(staticProof.success, true);
    assert.equal(staticProof.value[0]!.type, "clear");
    assert.ok(poses >= 6, `expected multiple halvings, got ${poses} poses`);
    // Each of the (2 * poses - 3) spans reads links[0].line twice in readLever; with W12 caching,
    // turnsInItself reads links[0].line only once across the entire proof (+2), instead of +2 per span.
    const maxExpectedReads: number = 2 * (2 * poses - 3) + 2;
    assert.ok(lineReads <= maxExpectedReads, `lineReads=${lineReads} exceeded cached bound ${maxExpectedReads} for ${poses} poses`);

    // Positive control: when intermediate link 1 bends 90 deg at t in [0.25, 0.75] (aligned on [0, 0.25],
    // horizontal along X on [0.75, 1]), spinning link 0 sweeps the cylinder into link 2 at x = 0.45.
    const bentProof = proveClearance(grounds, {
      pairs: [{ type: "apart", a: 1, b: 2, gap: 0.02 }],
      closed: [],
      domain: [{ from: 0, to: 1 }],
      resolution: Float64Array.of(0.01),
      slack: 0.001,
      until: "first",
      most: 200,
      place(at, out) {
        const t: number = at[0]!;
        const halfSpin: number = t;
        const sy: number = AutoMovieGeometryMath.sin(halfSpin);
        const cy: number = AutoMovieGeometryMath.cos(halfSpin);
        out.set([0, 0, 0, 0, sy, 0, cy], 0);
        // Bend link 1 about Z from 0 (t<=0.25) to pi/2 (t>=0.75), tilting cylinder axis into XZ plane.
        const bend: number = t <= 0.25 ? 0 : t >= 0.75 ? Math.PI / 2 : ((t - 0.25) / 0.5) * (Math.PI / 2);
        const sz: number = AutoMovieGeometryMath.sin(bend / 2);
        const cz: number = AutoMovieGeometryMath.cos(bend / 2);
        // q = qY(2t) * qZ(bend)
        out.set([0, 0, 0, -sy * sz, sy * cz, cy * sz, cy * cz], 7);
        out.set([0.45, 0, 0, 0, 0, 0, 1], 14);
      },
      vary(from, to, out) {
        const a: number = from[0]!;
        const b: number = to[0]!;
        const dt: number = b - a;
        out.fill(0);
        out[1] = 2 * dt; // link 0 turns
        const bendStart: number = Math.max(a, 0.25);
        const bendEnd: number = Math.min(b, 0.75);
        out[4] = bendEnd > bendStart ? ((bendEnd - bendStart) / 0.5) * (Math.PI / 2) : 0; // link 1 bends only on [0.25, 0.75]
      },
    });
    assert.equal(bentProof.success, true);
    assert.equal(bentProof.value[0]!.type, "below", "bending intermediate link must not reuse aligned turnsInItself=true");
  });

  test("boundPartTravel skips ball placement for purely translating chains and places it when a link turns", (): void => {
    const links: AutoMoviePhysicsClearancePreparing.ILink[] = [
      { parent: -1, line: { x: 0, y: 1, z: 0 }, solids: [] },
      { parent: 0, line: { x: 0, y: 1, z: 0 }, solids: [] },
    ];
    // Distinct endpoint orientations on link 1 (identity at A, 90° Y turn at B).
    const rawPlacesA = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1);
    const rawPlacesB = Float64Array.of(0.5, 0, 0, 0, 0, 0, 1, 1.5, 0, 0, 0, Math.SQRT1_2, 0, Math.SQRT1_2);
    let quatReadsA: number = 0;
    let quatReadsB: number = 0;
    const placesA = new Proxy(rawPlacesA, {
      get(target, prop) {
        if (prop === "10" || prop === "11" || prop === "12" || prop === "13") ++quatReadsA;
        return Reflect.get(target, prop, target);
      },
    });
    const placesB = new Proxy(rawPlacesB, {
      get(target, prop) {
        if (prop === "10" || prop === "11" || prop === "12" || prop === "13") ++quatReadsB;
        return Reflect.get(target, prop, target);
      },
    });
    const scratch = new Float64Array(3);
    let centreReads = 0;
    const rawBall = Float64Array.of(0.2, 0.3, 0.4, 0.5);
    const ball = new Proxy(rawBall, {
      get(target, prop) {
        if (prop === "0" || prop === "1" || prop === "2") ++centreReads;
        return Reflect.get(target, prop, target);
      },
    });
    const part: IClearancePart = {
      link: 1, ball, hull: null, span: 0.5, axes: null, spins: false, solids: [],
    };
    // Pure slide on both links: total travel is 0.5 + 0.25 = 0.75 with 0 centre or quaternion reads.
    const slideOnly = Float64Array.of(0.5, 0, 0, 0.25, 0, 0);
    const travelSlide = boundPartTravel(links, part, -1, placesA, placesB, slideOnly, scratch);
    assert.equal(travelSlide, 0.75);
    assert.equal(centreReads, 0);
    assert.equal(quatReadsA, 0);
    assert.equal(quatReadsB, 0);

    // Positive control: adding a turn on ancestor link 0 reads ball centre once (3 reads, reused across
    // both endpoints), rotates both distinct endpoint orientations, and matches the analytic lever bound.
    const withTurn = Float64Array.of(0.5, 0.2, 0, 0.25, 0, 0);
    const travelTurn = boundPartTravel(links, part, -1, placesA, placesB, withTurn, scratch);
    // Analytic levers about Y axis: at A, r=(1.2, 0.3, 0.4) -> sqrt(1.60); at B, rotated local=(0.4, 0.3, -0.2),
    // r=(1.4, 0.3, -0.2) -> sqrt(2.00); inner before link 0 is 0.25; avgLever + 0.125; plus spin 0.5*0.2.
    const analyticLever: number = (Math.hypot(1.2, 0.4) + Math.hypot(1.4, -0.2)) / 2 + 0.125;
    const analyticTravel: number = 0.75 + analyticLever * 0.2 + 0.5 * 0.2;
    assert.ok(travelTurn >= analyticTravel && travelTurn <= analyticTravel + 1e-12);
    assert.equal(centreReads, 3);
    assert.ok(quatReadsA >= 4 && quatReadsB >= 4);
  });

  test("ends an overlap as a form sinks", (): void => {
    const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
    function boxSolid(id: string, bottomY: number, topY: number): IAutoMovieRigSolid {
      const halfHeight: number = (topY - bottomY) / 2;
      return {
        kind: "box",
        id,
        material: "wax",
        halfExtents: { x: 0.02, y: halfHeight, z: 0.02 },
        transform: {
          position: { x: 0, y: bottomY + halfHeight, z: 0 },
          rotation: identity,
        },
      };
    }

    // Link 0: candle burning linearly from 200 mm at t = 0 to 50 mm at t = 1.5 s (rate 0.1 m/s).
    // Link 1: shelf whose lower face hangs at y = 160 mm directly over the candle.
    // Link 2: unread changing form that no pair references.
    const restCandle: readonly IAutoMovieRigSolid[] = [boxSolid("candle", 0, 0.2)];
    const shelf: readonly IAutoMovieRigSolid[] = [boxSolid("shelf", 0.16, 0.22)];
    const unreadRest: readonly IAutoMovieRigSolid[] = [boxSolid("unread", 0, 0.1)];
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: restCandle },
        { parent: -1, line: null, solids: shelf },
        { parent: -1, line: null, solids: unreadRest },
      ],
    });
    assert.equal(prepared.success, true);

    const builtByControl: Map<number, readonly IAutoMovieRigSolid[]> = new Map();
    let candleBuilds: number = 0;
    let unreadBuilds: number = 0;
    let candleQueries: number = 0;

    function candleAt(second: number): readonly IAutoMovieRigSolid[] {
      ++candleQueries;
      const clamped: number = Math.max(0, Math.min(1.5, second));
      const control: number = clamped / 1.5;
      const existing = builtByControl.get(control);
      if (existing !== undefined) return existing;
      ++candleBuilds;
      const height: number = 0.2 - 0.15 * control;
      const built: readonly IAutoMovieRigSolid[] = [boxSolid("candle", 0, height)];
      builtByControl.set(control, built);
      return built;
    }

    const shapes: AutoMoviePhysicsClearanceProof.IShapes = {
      solids(link, at) {
        if (link === 0) return candleAt(at[0]!);
        if (link === 2) {
          ++unreadBuilds;
          return [boxSolid("unread", 0, 0.1 + 0.05 * at[0]!)];
        }
        return null;
      },
      change(link, from, to) {
        if (link === 0) return 0.1 * (to[0]! - from[0]!);
        if (link === 2) return 0.05 * (to[0]! - from[0]!);
        return 0;
      },
    };

    const placeStatic: AutoMoviePhysicsClearanceProof.Place = (_at, out) => {
      out.fill(0);
      out[6] = 1;
      out[13] = 1;
      out[20] = 1;
    };
    const varyStatic: AutoMoviePhysicsClearanceProof.Vary = (_from, _to, out) => {
      out.fill(0);
    };
    const pair: AutoMoviePhysicsClearanceProof.IPair = {
      type: "apart",
      a: 0,
      b: 1,
      gap: 0,
    };

    // 1. Verify all four staged instants: t = 0 (-40 mm), t = 0.4 (0 mm), t = 0.75 (+35 mm), t = 1.5 (+110 mm).
    function probeInstant(
      second: number,
      withShapes: boolean,
      gap: number = 0,
    ): AutoMoviePhysicsClearanceProof.IAnswer {
      const res = AutoMoviePhysicsClearanceProof.prove({
        bodies: prepared.value,
        pairs: [{ ...pair, gap }],
        domain: [{ from: second, to: second }],
        place: placeStatic,
        vary: varyStatic,
        slack: 1e-6,
        resolution: Float64Array.of(0.001),
        until: "whole",
        most: 16,
        ...(withShapes && { shapes }),
      });
      assert.equal(res.success, true);
      return res.value[0]!;
    }

    const at0 = probeInstant(0, true, 0);
    assert.equal(at0.type, "below");
    assert.ok(Math.abs(at0.spans[0]!.worst!.distance - -0.04) < 1e-9);

    const at04Clear = probeInstant(0.4, true, 0);
    assert.equal(at04Clear.type, "clear");
    const at04Exact = probeInstant(0.4, true, 0.001);
    assert.equal(at04Exact.type, "below");
    assert.ok(Math.abs(at04Exact.spans[0]!.worst!.distance) < 1e-9);

    const at075Clear = probeInstant(0.75, true, 0.035);
    assert.equal(at075Clear.type, "clear");
    const at075Exact = probeInstant(0.75, true, 0.036);
    assert.equal(at075Exact.type, "below");
    assert.ok(Math.abs(at075Exact.spans[0]!.worst!.distance - 0.035) < 1e-9);

    const at15Clear = probeInstant(1.5, true, 0.11);
    assert.equal(at15Clear.type, "clear");
    const at15Exact = probeInstant(1.5, true, 0.111);
    assert.equal(at15Exact.type, "below");
    assert.ok(Math.abs(at15Exact.spans[0]!.worst!.distance - 0.11) < 1e-9);

    // Asking the same second again builds zero additional solids.
    const buildsBeforeRepeat: number = candleBuilds;
    const at075Repeat = probeInstant(0.75, true, 0);
    assert.equal(at075Repeat.type, "clear");
    assert.equal(candleBuilds, buildsBeforeRepeat);
    assert.equal(unreadBuilds, 0, "unread form must build zero solids");

    // 2. Negative control: omitting changing shapes keeps the rest 200 mm candle and reports 40 mm overlap at every instant.
    for (const second of [0, 0.4, 0.75, 1.5]) {
      const staticAns = probeInstant(second, false);
      assert.equal(staticAns.type, "below");
      assert.ok(Math.abs(staticAns.spans[0]!.worst!.distance - -0.04) < 1e-9);
    }

    // 3. Full interval proof over [0, 1.5] s brackets the overlap end at t = 0.4 s within resolution = 0.001 s.
    builtByControl.clear();
    candleBuilds = 0;
    candleQueries = 0;
    const intervalRes = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [pair],
      domain: [{ from: 0, to: 1.5 }],
      place: placeStatic,
      vary: varyStatic,
      slack: 1e-6,
      resolution: Float64Array.of(0.001),
      until: "whole",
      most: 256,
      shapes,
    });
    assert.equal(intervalRes.success, true);
    const intervalAns = intervalRes.value[0]!;
    assert.equal(intervalAns.type, "below");
    assert.equal(intervalAns.spans.length, 1);
    const span = intervalAns.spans[0]!;
    assert.equal(span.from[0], 0);
    assert.ok(span.missed.from !== null);
    assert.equal(span.missed.to, null);
    assert.ok(Math.abs(span.worst!.distance - -0.04) < 1e-9);
    assert.ok(
      span.to[0]! >= 0.4 && span.to[0]! <= 0.4 + 0.001,
      `overlap end bracket to=${span.to[0]} must bracket 0.4 within 0.001 s`,
    );
    // Remaining interval [span.to, 1.5] is certified clear.
    const clearAfter = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [pair],
      domain: [{ from: span.to[0]!, to: 1.5 }],
      place: placeStatic,
      vary: varyStatic,
      slack: 1e-6,
      resolution: Float64Array.of(0.001),
      until: "whole",
      most: 64,
      shapes,
    });
    assert.equal(clearAfter.success, true);
    assert.equal(clearAfter.value[0]!.type, "clear");
    // Work proof: unread form builds zero solids, each distinct queried control builds at most one solid.
    assert.equal(unreadBuilds, 0);
    assert.equal(candleBuilds, builtByControl.size);
    assert.ok(candleQueries >= candleBuilds);

    // 4. Intermediate bulge between two clear endpoints: 120 mm at t=0 and t=1, bulging to 180 mm at t=0.5 (20 mm overlap).
    function bulgeShapes(withBound: boolean): AutoMoviePhysicsClearanceProof.IShapes {
      const cache: Map<number, readonly IAutoMovieRigSolid[]> = new Map();
      return {
        solids(link, at) {
          if (link !== 0) return null;
          const t: number = at[0]!;
          const existing = cache.get(t);
          if (existing !== undefined) return existing;
          const height: number = 0.12 + 0.12 * Math.min(t, 1 - t);
          const built: readonly IAutoMovieRigSolid[] = [boxSolid("bulge", 0, height)];
          cache.set(t, built);
          return built;
        },
        change(link, from, to) {
          return withBound && link === 0 ? 0.12 * (to[0]! - from[0]!) : 0;
        },
      };
    }
    const bulgeCaught = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [pair],
      domain: [{ from: 0, to: 1 }],
      place: placeStatic,
      vary: varyStatic,
      slack: 1e-5,
      resolution: Float64Array.of(0.001),
      until: "whole",
      most: 256,
      shapes: bulgeShapes(true),
    });
    assert.equal(bulgeCaught.success, true);
    assert.equal(bulgeCaught.value[0]!.type, "below");
    assert.ok(Math.abs(bulgeCaught.value[0]!.spans[0]!.worst!.distance - -0.02) < 1e-6);

    // Control without surface-change bound falsely accepts [0, 1] as clear from the two clear endpoints alone.
    const bulgeMissed = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [pair],
      domain: [{ from: 0, to: 1 }],
      place: placeStatic,
      vary: varyStatic,
      slack: 1e-5,
      resolution: Float64Array.of(0.001),
      until: "whole",
      most: 256,
      shapes: bulgeShapes(false),
    });
    assert.equal(bulgeMissed.success, true);
    assert.equal(bulgeMissed.value[0]!.type, "clear");
  });

  test("refuses empty, broken and unsupported changing solids while keeping valid pairs", (): void => {
    const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
    function boxSolid(id: string, bottomY: number, topY: number): IAutoMovieRigSolid {
      const halfHeight: number = (topY - bottomY) / 2;
      return {
        kind: "box",
        id,
        material: "wax",
        halfExtents: { x: 0.02, y: halfHeight, z: 0.02 },
        transform: {
          position: { x: 0, y: bottomY + halfHeight, z: 0 },
          rotation: identity,
        },
      };
    }

    const openPlate: IAutoMovieRigSolid = {
      kind: "mesh",
      id: "open-plate",
      material: "wax",
      closed: false,
      transform: { position: { x: 0, y: 0.16, z: 0 }, rotation: identity },
      positions: Float64Array.of(-0.1, 0, -0.1, 0.1, 0, -0.1, 0, 0, 0.1),
      indices: Uint32Array.of(0, 1, 2),
    };
    const brokenMesh: IAutoMovieRigSolid = {
      kind: "mesh",
      id: "broken-form",
      material: "wax",
      closed: true,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      positions: Float64Array.of(0, 0, 0),
      indices: Uint32Array.of(0, 1, 2),
    };

    // Link 0: changing valid candle.
    // Link 1: static shelf at y = [0.25, 0.30] (clear of candle).
    // Link 2: empty at rest AND static (`shapes.solids(2, at)` returns null).
    // Link 3: valid box at rest, dynamically returns a broken mesh.
    // Link 4: valid box at rest, dynamically returns an open mesh surface.
    // Link 5: valid box at rest, dynamically returns an empty solid list.
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [boxSolid("candle", 0, 0.2)] },
        { parent: -1, line: null, solids: [boxSolid("shelf", 0.25, 0.3)] },
        { parent: -1, line: null, solids: [] },
        { parent: -1, line: null, solids: [boxSolid("good-3", 0, 0.1)] },
        { parent: -1, line: null, solids: [boxSolid("good-4", 0, 0.1)] },
        { parent: -1, line: null, solids: [boxSolid("good-5", 0, 0.1)] },
      ],
    });
    assert.equal(prepared.success, true);

    const candleSolid: readonly IAutoMovieRigSolid[] = [boxSolid("candle-now", 0, 0.15)];
    const brokenSolids: readonly IAutoMovieRigSolid[] = [brokenMesh];
    const openSolids: readonly IAutoMovieRigSolid[] = [openPlate];
    const emptySolids: readonly IAutoMovieRigSolid[] = [];

    const shapes: AutoMoviePhysicsClearanceProof.IShapes = {
      solids(link) {
        if (link === 0) return candleSolid;
        if (link === 3) return brokenSolids;
        if (link === 4) return openSolids;
        if (link === 5) return emptySolids;
        return null;
      },
      change(link, from, to) {
        const span: number = to[0]! - from[0]!;
        return link === 0 ? 0.05 * span : 0;
      },
    };
    const placeStatic: AutoMoviePhysicsClearanceProof.Place = (_at, out) => {
      out.fill(0);
      for (let l: number = 0; l < 6; ++l) out[7 * l + 6] = 1;
    };
    const varyStatic: AutoMoviePhysicsClearanceProof.Vary = (_from, _to, out) => {
      out.fill(0);
    };

    const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = [
      { type: "apart", a: 0, b: 1, gap: 0 }, // valid clear control
      { type: "apart", a: 2, b: 1, gap: 0 }, // Finding 1: empty at rest & null in shapes
      { type: "apart", a: 5, b: 1, gap: 0 }, // Finding 1b: dynamic empty solid list
      { type: "apart", a: 3, b: 1, gap: 0 }, // Finding 2: broken changing surface
      { type: "inside", a: 1, b: 4, gap: 0 }, // Finding 3a: clearanceFault on dynamic open mesh
      { type: "apart", a: 1, b: 4, gap: 0 }, // Finding 3b: proofFault on dynamic open mesh vs zero-radius box
    ];

    // Check both proveOverTime (1D) and proveOverBox (2D).
    for (const dim of [1, 2] as const) {
      const result = AutoMoviePhysicsClearanceProof.prove({
        bodies: prepared.value,
        pairs,
        domain: dim === 1
          ? [{ from: 0, to: 1 }]
          : [{ from: 0, to: 1 }, { from: 0, to: 1 }],
        place: placeStatic,
        vary: varyStatic,
        slack: 0.001,
        resolution: dim === 1
          ? Float64Array.of(0.01)
          : Float64Array.of(0.05, 0.05),
        until: "whole",
        most: 64,
        shapes,
      });
      // Preparation error on broken changing solid is surfaced without discarding other pair answers.
      assert.equal(result.success, false, `dim=${dim}: broken changing solid must report error`);
      assert.ok(result.errors.length >= 1, `dim=${dim}: broken changing solid must include finding`);

      // Valid changing-candle vs shelf pair stays certified clear.
      assert.equal(result.value[0]!.type, "clear", `dim=${dim}: valid control must stay clear`);

      // Finding 1: empty static link beside an unrelated changing form must be untested, never clear.
      assert.equal(result.value[1]!.type, "untested", `dim=${dim}: empty static link must be untested`);
      assert.equal(result.value[1]!.least, -Infinity);
      assert.equal(result.value[1]!.reason, "Link 2 has no solid.");

      // Finding 1b: dynamically empty solid list must be untested, never clear.
      assert.equal(result.value[2]!.type, "untested", `dim=${dim}: dynamic empty link must be untested`);
      assert.equal(result.value[2]!.reason, "Link 5 has no solid.");

      // Finding 2: broken changing surface must keep its fault reason on the pair, never clear.
      assert.equal(result.value[3]!.type, "untested", `dim=${dim}: broken changing solid must be untested`);
      assert.equal(result.value[3]!.least, -Infinity);
      assert.ok(
        result.value[3]!.reason !== null && result.value[3]!.reason.includes("broken-form"),
        `dim=${dim}: expected broken-form fault, got ${result.value[3]!.reason}`,
      );

      // Finding 3a: clearanceFault on dynamic open surface for `inside`.
      assert.equal(result.value[4]!.type, "untested", `dim=${dim}: inside open changing mesh must be untested`);
      assert.ok(
        result.value[4]!.reason !== null && result.value[4]!.reason.includes("open surface"),
        `dim=${dim}: expected open surface inside fault, got ${result.value[4]!.reason}`,
      );

      // Finding 3b: proofFault on dynamic open surface vs zero-radius box.
      assert.equal(result.value[5]!.type, "untested", `dim=${dim}: apart open changing mesh must fail proofFault`);
      assert.ok(
        result.value[5]!.reason !== null && result.value[5]!.reason.includes("open surface"),
        `dim=${dim}: expected open surface proofFault, got ${result.value[5]!.reason}`,
      );
    }

    // Finding 4: multi-parameter box with interior bulge between clear corners is caught by box-wide change bound.
    const bulgeCache: Map<string, readonly IAutoMovieRigSolid[]> = new Map();
    const boxBulgeShapes: AutoMoviePhysicsClearanceProof.IShapes = {
      solids(link, at) {
        if (link !== 0) return null;
        const u: number = at[0]!;
        const v: number = at[1]!;
        const key: string = `${u},${v}`;
        const cached = bulgeCache.get(key);
        if (cached !== undefined) return cached;
        // Clear (height 0.15 < 0.25) on boundary, bulges to 0.28 (30 mm overlap) at centre (0.5, 0.5).
        const tent: number = Math.min(u, 1 - u, v, 1 - v);
        const height: number = 0.15 + 0.26 * tent;
        const built: readonly IAutoMovieRigSolid[] = [boxSolid("bulge-2d", 0, height)];
        bulgeCache.set(key, built);
        return built;
      },
      change(link, from, to) {
        if (link !== 0) return 0;
        const du: number = to[0]! - from[0]!;
        const dv: number = to[1]! - from[1]!;
        return 0.26 * Math.max(du, dv);
      },
    };
    const boxBulge = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 1 }, { from: 0, to: 1 }],
      place: placeStatic,
      vary: varyStatic,
      slack: 1e-4,
      resolution: Float64Array.of(0.05, 0.05),
      until: "whole",
      most: 256,
      shapes: boxBulgeShapes,
    });
    assert.equal(boxBulge.success, true);
    assert.equal(boxBulge.value[0]!.type, "below");
    const bulgeWitnesses = boxBulge.value[0]!.spans.flatMap((s) => (s.worst ? [s.worst] : []));
    assert.ok(bulgeWitnesses.length > 0);
    assert.ok(Math.min(...bulgeWitnesses.map((w) => w.distance)) < -0.02);

    // Failed intermediate build sentinel (`kind: "hull"` with empty `points: []`), both alone
    // and alongside a valid sibling solid, must report a fault and mark the pair untested (never clear).
    const emptyHullSentinel: IAutoMovieRigSolid = {
      kind: "hull",
      id: "failed-intermediate",
      material: "wax",
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: [],
    };
    const sentinelAlone: readonly IAutoMovieRigSolid[] = [emptyHullSentinel];
    const sentinelWithSibling: readonly IAutoMovieRigSolid[] = [
      boxSolid("valid-sibling", 0, 0.1),
      emptyHullSentinel,
    ];
    for (const badSolids of [sentinelAlone, sentinelWithSibling]) {
      const sentinelRes = AutoMoviePhysicsClearanceProof.prove({
        bodies: prepared.value,
        pairs: [
          { type: "apart", a: 0, b: 1, gap: 0 },
          { type: "apart", a: 3, b: 1, gap: 0 },
        ],
        domain: [{ from: 0, to: 1 }],
        place: placeStatic,
        vary: varyStatic,
        slack: 0.001,
        resolution: Float64Array.of(0.01),
        until: "whole",
        most: 64,
        shapes: {
          solids(link) {
            if (link === 0) return candleSolid;
            if (link === 3) return badSolids;
            return null;
          },
          change(link, from, to) {
            return link === 0 ? 0.05 * (to[0]! - from[0]!) : 0;
          },
        },
      });
      assert.equal(sentinelRes.success, false, "empty hull sentinel must report preparation error");
      assert.ok(
        sentinelRes.errors.some((e) => e.reason.includes("failed-intermediate")),
        "preparation error must name the failed-intermediate solid",
      );
      assert.equal(sentinelRes.value[0]!.type, "clear", "unrelated valid pair must stay clear");
      assert.equal(sentinelRes.value[1]!.type, "untested", "pair with empty hull sentinel must be untested");
      assert.equal(sentinelRes.value[1]!.least, -Infinity);
      assert.ok(
        sentinelRes.value[1]!.reason !== null &&
          sentinelRes.value[1]!.reason.includes("failed-intermediate"),
      );
    }
  });
});
