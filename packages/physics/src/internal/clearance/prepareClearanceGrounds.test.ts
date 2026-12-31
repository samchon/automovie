import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import type { IClearancePair } from "./IClearancePair";
import type { IClearancePose } from "./IClearancePose";
import { prepareChangingShapes } from "./prepareChangingShapes";
import { prepareClearanceGrounds } from "./prepareClearanceGrounds";
import { prepareClearancePart } from "./prepareClearancePart";
import { proveClearance } from "./proveClearance";

type IBodies = AutoMoviePhysicsClearancePreparing.IPrepared;

const base = { material: "steel", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };

/** A cylinder, whose prism follows the slack of a proof, and two balls. */
const SOLIDS: readonly IAutoMovieRigSolid[] = [
  { ...base, kind: "cylinder", id: "post", radius: 0.1, halfLength: 0.2 },
  { ...base, kind: "sphere", id: "low", radius: 0.1 },
  { ...base, kind: "sphere", id: "high", radius: 0.05 },
];

const createBodies = (): IBodies => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: SOLIDS.map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  return prepared.value;
};

test("real selections read each list once and prepare each slack once across links and intervals", () => {
  const counts = [8, 16].map((count) => {
    let rows = 0;
    let balls = 0;
    const list: readonly IAutoMovieRigSolid[] = new Proxy([SOLIDS[0]!], {
      get(target, key) {
        if (key === "0") ++rows;
        return Reflect.get(target, key, target);
      },
    });
    const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
    const grounds = prepareClearanceGrounds();
    const slacks = [0.001, 0.02];
    for (const parent of [-1, 0]) {
      const links = Array.from({ length: count }, (_, i) => ({
        parent: i === 0 ? -1 : parent,
        line: i % 2 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
        solids: list,
      }));
      const result = select({ links });
      assert.ok(result.success);
      const cached = grounds({ ...result.value, get balls() {
        ++balls;
        return result.value.balls;
      } });
      const fresh = prepareClearanceGrounds()(AutoMoviePhysicsClearancePreparing.prepare({
        links: links.map((link) => ({ ...link, solids: [SOLIDS[0]!] })),
      }).value);
      for (const slack of slacks) {
        const before = balls;
        for (let i = 0; i < count; ++i) {
          const reads = balls;
          const part = cached.partOf(i, slack);
          if (i > 0 || parent !== -1) assert.equal(balls, reads);
          assert.equal(part.spins, i % 2 === 0);
          assert.deepEqual(part, fresh.partOf(i, slack));
        }
        if (parent === -1) assert.ok(balls > before);
        assert.ok(balls - before <= 1);
      }
    }
    return { rows, balls };
  });
  for (const { rows, balls } of counts) {
    assert.ok(rows > 0 && rows <= 1);
    assert.ok(balls > 0 && balls <= 2);
  }
});

test("repaired lists report each new occurrence while carrier faults leave the shape intact", () => {
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const bad: IAutoMovieRigSolid = { ...base, id: "bad", kind: "sphere", radius: -1 };
  const valid = { parent: -1, line: null, solids: [SOLIDS[1]!] };
  const broken = { ...valid, solids: [bad, ...valid.solids] };
  const displaced = { ...valid, parent: 4 };
  const moved = { ...valid, solids: [SOLIDS[2]!] };
  const first = select({ links: [displaced, broken, broken] });
  const second = select({ links: [broken, valid, moved] });
  assert.equal(first.success, false);
  assert.equal(second.success, false);
  assert.deepEqual(first.errors.map(({ segments }) => segments), [
    ["links", 0, "parent"], ["links", 1, "solids", 0], ["links", 2, "solids", 0],
  ]);
  assert.deepEqual(second.errors.map(({ segments }) => segments), [["links", 0, "solids", 0]]);
  assert.deepEqual(second, AutoMoviePhysicsClearancePreparing.prepare({ links: [broken, valid, moved] }));
  assert.equal(first.value.links[0]!.solids, second.value.links[1]!.solids);
  assert.notEqual(second.value.links[1]!.solids, second.value.links[2]!.solids);
  assert.notEqual(second.value.balls[7], second.value.balls[11]);
  const temporary = select({ links: [valid] }, new Set(valid.solids));
  assert.notEqual(temporary.value.cores[0]![0], second.value.cores[1]![0]);
  assert.equal(select({ links: [valid] }).value.links[0]!.solids, second.value.links[1]!.solids);
});

test("nested proofs over a repeated list retain the outer pose and the inner findings", () => {
  const link = { parent: -1, line: null, solids: [SOLIDS[1]!] };
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({ links: [link, link] }).value;
  const prove = AutoMoviePhysicsClearanceProof.prepare()(bodies);
  const ask = (x: number): AutoMoviePhysicsClearanceProof.IAsked => ({
    pairs: [{ type: "apart", a: 0, b: 1, gap: 0.05 }],
    slack: 0.001, domain: [{ from: 0, to: 1 }], resolution: Float64Array.of(0.01), until: "whole", most: 200,
    place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1]),
    vary: (_, __, out) => out.fill(0),
  });
  const outer = ask(1);
  const inner = ask(0.1);
  const expected = AutoMoviePhysicsClearanceProof.prove({ ...inner, bodies });
  assert.equal(expected.value[0]!.type, "below");
  let calls = 0;
  const answer = prove({ ...outer, place: (point, out) => {
    outer.place(point, out);
    assert.deepEqual(prove(inner), expected);
    ++calls;
  } });
  assert.ok(calls > 0);
  assert.equal(answer.value[0]!.type, "clear");
  assert.deepEqual(answer, AutoMoviePhysicsClearanceProof.prove({ ...outer, bodies }));
  assert.equal(bodies.links[0]!.solids, bodies.links[1]!.solids);
});

test("the solids of a link are taken once for each slack, however many proofs ask for them", (): void => {
  const bodies: IBodies = createBodies();
  let count: number = 0;
  // The ball around a link is read once whenever its solids are taken.
  const { partOf } = prepareClearanceGrounds()({ ...bodies, get balls(): Float64Array {
    ++count;
    return bodies.balls;
  } });
  for (let proof: number = 0; proof < 4; ++proof) for (const link of [0, 1]) partOf(link, 0.001);
  assert.equal(count, 2);
  partOf(0, 0.02);
  assert.equal(count, 3);
  assert.equal(partOf(0, 0.001), partOf(0, 0.001));
  assert.equal(count, 3);
});

test("a recently reused proof slack keeps its prepared parts at capacity", () => {
  const grounds = prepareClearanceGrounds()(createBodies());
  const hot = grounds.partOf(1, 0.001);
  const cold = grounds.partOf(1, 0.002);
  for (let i = 3; i <= 64; ++i) grounds.partOf(1, i / 1000);
  assert.equal(grounds.partOf(1, 0.001), hot);
  grounds.partOf(1, 0.065);
  assert.equal(grounds.partOf(1, 0.001), hot);
  assert.notEqual(grounds.partOf(1, 0.002), cold);
});

test.each([8, 16])("retiring %i proof slacks releases their solids even after a larger workspace is needed", (extra): void => {
  const bodies: IBodies = createBodies();
  const grounds = prepareClearanceGrounds()(bodies);
  const ask = (slack: number): AutoMoviePhysicsClearanceProof.IAsked => ({
    pairs: [{ type: "apart", a: 1, b: 2, gap: 0.05 }],
    slack,
    domain: [{ from: 0, to: 1 }],
    resolution: Float64Array.of(0.01),
    until: "whole",
    most: 2,
    place: (_, out) => out.set([
      0, 0, 0, 0, 0, 0, 1,
      0, 0, 0, 0, 0, 0, 1,
      1, 0, 0, 0, 0, 0, 1,
    ]),
    vary: (_, __, out) => out.fill(0),
  });
  const first: number = 0.001;
  const initial = proveClearance(grounds, ask(first));
  assert.ok(initial.success && initial.value[0]!.type === "clear");
  const work = grounds.workspace();
  const retired = grounds.partOf(1, first).solids[0]!;
  for (let i: number = 1; i < 64 + extra; ++i) {
    const asked = ask(first * (i + 1));
    assert.deepEqual(proveClearance(grounds, asked), AutoMoviePhysicsClearanceProof.prove({ bodies, ...asked }));
    assert.equal(grounds.workspace(), work);
  }
  assert.ok(work.overlaps.size <= 64 * 2);
  assert.ok(!work.overlaps.has(retired));
  grounds.partOf(0, first);
  const larger = grounds.workspace();
  assert.ok(larger.overlaps.size <= 63 * 2 + 1);
  assert.ok(!larger.overlaps.has(retired));
  assert.deepEqual(proveClearance(grounds, ask(first)), initial);
});

test("links of another set with the same solids take their form over, whatever their number and their carrier are", (): void => {
  const bodies: IBodies = createBodies();
  const [post, low, high] = bodies.links;
  /** The same solids behind a link without any, in another order and carried by it. */
  const other: IBodies = {
    ...bodies,
    links: [{ parent: -1, line: null, solids: [] }, { ...high!, parent: 0 }, { ...post!, parent: 0 }, low!],
    balls: Float64Array.from([-1, 2, 0, 1].flatMap((link) => (link < 0 ? [0, 0, 0, 0] : [...bodies.balls.subarray(4 * link, 4 * link + 4)]))),
    faults: [null, null, null, null],
    trees: [[], bodies.trees[2]!, bodies.trees[0]!, bodies.trees[1]!],
    cores: [[], bodies.cores[2]!, bodies.cores[0]!, bodies.cores[1]!],
  };
  let count: number = 0;
  const counted: IBodies = { ...other, get balls(): Float64Array {
    ++count;
    return other.balls;
  } };
  const groundsOf = prepareClearanceGrounds();
  const first = groundsOf(bodies);
  for (const link of [0, 1, 2]) first.partOf(link, 0.001);
  const second = groundsOf(counted);
  const fresh = prepareClearanceGrounds()(other);
  for (const link of [1, 2, 3]) assert.deepEqual(second.partOf(link, 0.001), fresh.partOf(link, 0.001));
  assert.equal(count, 0);
  // Another slack asks for a finer prism.
  assert.deepEqual(second.partOf(2, 0.02), fresh.partOf(2, 0.02));
  assert.equal(count, 1);
  assert.notDeepEqual(second.partOf(2, 0.02).solids, second.partOf(2, 0.001).solids);
});

test("the turn of a link leaves a post on its line where it is, and shared solids tell it for each link anew", (): void => {
  const beside: IAutoMovieRigSolid = { ...SOLIDS[0]!, transform: { ...base.transform, position: { x: 0.1, y: 0, z: 0 } } } as IAutoMovieRigSolid;
  const [post, aside] = [[SOLIDS[0]!], [beside]];
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [
    { parent: -1, line: { x: 0, y: 1, z: 0 }, solids: post },
    { parent: 0, line: { x: 1, y: 0, z: 0 }, solids: post },
    { parent: 0, line: { x: 0, y: 1, z: 0 }, solids: aside },
    { parent: 0, line: null, solids: post },
  ] });
  assert.ok(prepared.success);
  // Every link gets one list of solids, so the form of the post is made once.
  const { links } = prepared.value;
  const shared: IBodies = { ...prepared.value, links: links.map((one, link) => (link === 2 ? one : { ...one, solids: links[0]!.solids })) };
  const { partOf } = prepareClearanceGrounds()(shared);
  assert.deepEqual([0, 1, 2, 3].map((link) => partOf(link, 0.001).spins), [true, false, false, false]);
  assert.equal(partOf(0, 0.001).solids, partOf(1, 0.001).solids);
});

test("the order in which pairs and slacks are proven over the same solids changes no answer", (): void => {
  const bodies: IBodies = createBodies();
  const { kept, fresh } = readEveryOrder(
    () => AutoMoviePhysicsClearanceProof.prepare()(bodies),
    [0.02, 0.001].flatMap((slack) => [[1], [2], [2, 1]].map((others): AutoMoviePhysicsClearanceProof.IAsked => ({
      slack, pairs: others.map((b) => ({ type: "apart", a: 0, b, gap: 0.05 })),
      domain: [{ from: 0, to: 1 }], resolution: Float64Array.of(0.01), until: "whole", most: 200,
      // The balls go 2 m along x past the post, 0.02 and 0.3 m from it.
      place: ([second], out) => out.set([0, 0, 0, 0, 0, 0, 1, 2 * second! - 1, 0, 0.22, 0, 0, 0, 1, 2 * second! - 1, 0, 0.45, 0, 0, 0, 1]),
      vary: ([from], [to], out) => out.set([0, 0, 0, 2 * (to! - from!), 0, 0, 2 * (to! - from!), 0, 0]),
    }))),
  );
  assert.deepEqual(kept, fresh);
  assert.deepEqual(fresh["forward"]!.map(([one]) => one!.value.map(({ type }) => type).join()),
    ["below", "clear", "clear,below", "below", "clear", "clear,below"]);
});

test("proveClearance reuses prepared parents across repeated intervals and resolves each pair side once at N and 2N", (): void => {
  for (const count of [8, 16]) {
    const raw = AutoMoviePhysicsClearancePreparing.prepare({
      links: Array.from({ length: count + 1 }, (_, i) => ({
        parent: i === 0 ? -1 : i - 1,
        line: null,
        solids: [{
          ...base,
          kind: "sphere" as const,
          id: `ball${i}`,
          radius: 0.05,
        }],
      })),
    });
    assert.ok(raw.success);
    let parentReads: number = 0;
    const trackedBodies: IBodies = {
      ...raw.value,
      links: raw.value.links.map((link) => ({
        get parent(): number {
          ++parentReads;
          return link.parent;
        },
        line: link.line,
        solids: link.solids,
      })),
    };
    const grounds = prepareClearanceGrounds()(trackedBodies);
    const setupParentReads: number = parentReads;
    assert.equal(setupParentReads, count + 1);

    let partLookups: number = 0;
    let workspaces: number = 0;
    const countedGrounds = {
      ...grounds,
      workspace: () => {
        ++workspaces;
        return grounds.workspace();
      },
      partOf: (link: number, slack: number) => {
        ++partLookups;
        return grounds.partOf(link, slack);
      },
    };
    const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = Array.from(
      { length: count },
      (_, i) => ({ type: "apart", a: 0, b: i + 1, gap: 0.02 }),
    );
    // Zero-budget check: proveClearance setup reads 0 link.parent fields across repeated calls.
    const zeroAsked: AutoMoviePhysicsClearanceProof.IAsked = {
      pairs,
      domain: [{ from: 0, to: 1 }],
      slack: 0.001,
      resolution: Float64Array.of(0.01),
      until: "each",
      most: 0,
      place: (_at, out) => { out.fill(0); },
      vary: (_a, _b, out) => { out.fill(0); },
    };
    const beforeZeroParts: number = partLookups;
    const zeroAns = proveClearance(countedGrounds, zeroAsked);
    assert.ok(zeroAns.success && zeroAns.value.every((ans) => ans.type === "undecided"));
    assert.equal(partLookups - beforeZeroParts, 0);
    assert.equal(workspaces, 0);
    assert.equal(parentReads, setupParentReads, "proveClearance setup must read 0 link.parent fields");

    const intervals: readonly (readonly [number, number])[] = [
      [0, 0.25],
      [0.25, 0.5],
      [0.5, 0.75],
      [0.75, 1],
    ];
    for (const [from, to] of intervals) {
      const beforeParts: number = partLookups;
      const asked: AutoMoviePhysicsClearanceProof.IAsked = {
        pairs,
        domain: [{ from, to }],
        slack: 0.001,
        resolution: Float64Array.of(0.01),
        until: "each",
        most: 200,
        place: ([t], out) => {
          out.fill(0);
          out[6] = 1;
          for (let i: number = 1; i <= count; ++i) {
            const at: number = 7 * i;
            out[at] = 0.2 * t!;
            out[at + 1] = 0.5 + 0.1 * i;
            out[at + 6] = 1;
          }
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = 0.2 * (b! - a!);
        },
      };
      const warm = proveClearance(countedGrounds, asked);
      const cold = AutoMoviePhysicsClearanceProof.prove({ bodies: raw.value, ...asked });
      assert.deepEqual(warm, cold);
      assert.ok(warm.success && warm.value.every((ans) => ans.type === "clear"));
      // Each apart pair resolves partA and partB once (2 * count), never twice (4 * count).
      assert.equal(partLookups - beforeParts, 2 * count);
    }
    // Only boundPartTravel's chain walk (sum_{i=1..count} i per interval) reads link.parent;
    // proveClearance adds 0 per-call parent array scans across all 4 intervals.
    assert.equal(workspaces, intervals.length);
    const chainStepsPerInterval: number = (count * (count + 1)) / 2;
    assert.equal(parentReads - setupParentReads, intervals.length * chainStepsPerInterval);
  }
});

test.each([8, 16])("prepareChangingShapes caches static and repeated dynamic pairs across 32 poses at N=%i with exact edit parity", (count): void => {
  const dynA: readonly IAutoMovieRigSolid[] = [SOLIDS[1]!];
  const dynB: readonly IAutoMovieRigSolid[] = [SOLIDS[2]!];
  const raw = AutoMoviePhysicsClearancePreparing.prepare({
    links: Array.from({ length: count + 1 }, () => ({ parent: -1, line: null, solids: dynA })),
  });
  assert.ok(raw.success);
  const parts = Array.from({ length: count + 1 }, (_, i) => ({
    ...prepareClearancePart(raw.value, i, 0.01),
    spins: false,
  }));
  const pairs: readonly IClearancePair[] = Array.from({ length: count }, (_, i) => ({
    number: i,
    type: "apart" as const,
    gap: 0.01,
    balls: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1),
    common: -1,
    read: null,
    a: parts[0]!,
    b: parts[i + 1]!,
  }));
  let resolutions = 0;
  const shapes: AutoMoviePhysicsClearanceProof.IShapes = {
    solids: (link, at) => {
      ++resolutions;
      return link % 2 === 0 ? (at[0]! < 0.5 ? dynA : dynB) : null;
    },
    change: () => 0,
  };
  const changing = prepareChangingShapes(raw.value.links, shapes, 0.01, () => {});
  const poses: IClearancePose[] = Array.from({ length: 32 }, (_, k) => ({
    at: Float64Array.of(k / 32),
    places: new Float64Array(7 * (count + 1)),
    counts: true,
    loops: [],
  }));

  const origOf = Float64Array.of;
  let ballsAllocs: number = 0;
  try {
    Float64Array.of = function (...args: number[]) {
      if (args.length === 8) ++ballsAllocs;
      return origOf.apply(Float64Array, args);
    };
    const seenFirstHalf = new Map<number, ReturnType<typeof changing.resolvePair>>();
    const seenSecondHalf = new Map<number, ReturnType<typeof changing.resolvePair>>();
    for (const pose of poses) {
      const half = pose.at[0]! < 0.5 ? seenFirstHalf : seenSecondHalf;
      for (const pair of pairs) {
        const res = changing.resolvePair(pair, pose);
        assert.equal(res.fault, null);
        // Link 0 switches between radius 0.1 (dynA) and 0.05 (dynB); even b links also switch, odd b links stay static 0.1.
        const expectedA: number = pose.at[0]! < 0.5 ? 0.1 : 0.05;
        const expectedB: number = pair.b.link % 2 === 0 ? expectedA : 0.1;
        assert.equal(res.pair.balls[3], expectedA);
        assert.equal(res.pair.balls[7], expectedB);
        const prev = half.get(pair.number);
        if (prev !== undefined) {
          assert.equal(res, prev, "repeated poses with identical shapes must return the cached resolved pair");
        } else {
          half.set(pair.number, res);
        }
      }
    }
    // Each of the N pairs has only 2 distinct shape combinations across all 32 poses -> exactly 2 * count allocations (down from 32 * count).
    assert.equal(ballsAllocs, 2 * count, `expected ${2 * count} dynamic balls allocations, got ${ballsAllocs}`);
  } finally {
    Float64Array.of = origOf;
  }
  // Neighbouring spans share the same endpoint. Re-reading the endpoint
  // for all its pairs resolves no link twice and stores no other pose.
  for (const pose of poses) {
    for (const pair of pairs) changing.resolvePair(pair, pose);
    assert.equal(pose.resolved?.links.size, count + 1);
  }
  assert.equal(resolutions, poses.length * (count + 1));
  const first = poses[0]!;
  const other = prepareChangingShapes(raw.value.links, {
    solids: () => dynB, change: () => 0,
  }, 0.01, () => {});
  assert.equal(other.resolvePair(pairs[0]!, first).pair.balls[3], 0.05);
  assert.equal(first.resolved?.links.size, 2);
  assert.equal(changing.resolvePair(pairs[0]!, first).pair.balls[3], 0.1);
  assert.equal(resolutions, poses.length * (count + 1) + 2);
});
