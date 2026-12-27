import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { prepareClearanceGrounds } from "./prepareClearanceGrounds";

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
