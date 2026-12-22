import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain as Chain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSocial as Social } from "./AutoMovieMotionHumanSocial";

const location = {
  file: "packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.lowFive.test.ts",
  line: 23, column: 17,
};
const participants = [
  { performer: "winner", action: "offer", side: "right", role: "initiator" },
  { performer: "runner", action: "answer", side: "right", role: "responder" },
] as const;

function prepare(x: number) {
  const compiler = motionSession();
  const chains = Chain.together(participants.map(({ performer, action, role }) => ({
    chain: Chain.subject(performer).play({ id: "stand", location, ...Everyday.stand({ hold: 0.3 }) }),
    playing: { id: action, location, ...Social.lowFive({
      participants, role, approach: 0.35, hold: 0.25, withdraw: 0.35, width: 0.09,
    }) },
  })));
  const performers = participants.map(({ performer: id }, i) => ({
    id, location,
    source: {
      type: "spawn" as const, subject: analyticHuman({ id, location }),
      frame: {
        position: { x: i ? x : 0, y: 0, z: i ? 0.3 : 0 },
        rotation: { x: 0, y: i ? Math.sqrt(3) / 2 : 0, z: 0, w: i ? 0.5 : 1 },
      },
    },
    actions: chains[i]!.actions,
  }));
  return compiler.motion.author.prepare({ type: "performance", id: "low", location, performers }, {
    frames: participants.map(({ performer }) => ({ type: "site", performer, path: ["palmRight"] } as const)),
  });
}

test("the low five holds opposed palms at measured hip height and refuses a distant partner", () => {
  const result = prepare(-0.72);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const sample = (filmSecond: number) => {
    const read = result.value.read({ filmSecond });
    if (!read.success) assert.fail(JSON.stringify(read.errors));
    return read.value.performers.map((actor) => actor.frames[0]!.world);
  };
  const arrival = sample(0.65);
  const a = arrival[0]!, b = arrival[1]!;
  const normal = { x: 0, y: 1, z: 0 };
  assert.ok(V.distance(a.translation, b.translation) < 0.001);
  assert.ok(Math.abs(a.translation.y - 0.96) < 0.001, JSON.stringify(a.translation));
  assert.ok(Q.rotateVector(a.rotation, normal).y > 0.999);
  assert.ok(Q.rotateVector(b.rotation, normal).y < -0.999);
  assert.deepEqual(sample(0.8), arrival);
  const after = sample(1.2);
  assert.ok(V.distance(after[0]!.translation, after[1]!.translation) > 0.1);
  assert.deepEqual(sample(0.65), arrival);
  const refused = prepare(-1.92);
  assert.equal(refused.success, false);
  assert.ok(refused.errors.some((error) => error.kind === "reach"));
});
