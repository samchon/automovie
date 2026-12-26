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
  const { partOf } = prepareClearanceGrounds({ ...bodies, get balls(): Float64Array {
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

test("the order in which pairs and slacks are proven over the same solids changes no answer", (): void => {
  const bodies: IBodies = createBodies();
  const { kept, fresh } = readEveryOrder(
    () => AutoMoviePhysicsClearanceProof.prepare(bodies),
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
