import assert from "node:assert/strict";
import { test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain as Chain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSocial as Social } from "./AutoMovieMotionHumanSocial";

const location = {
  file: "packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.supportWalk.test.ts",
  line: 28, column: 17,
};
const rotation = { x: 0, y: 0, z: 0, w: 1 };
const contacts = [
  ["forearmLeft", "b", "shoulderRight"],
  ["forearmRight", "c", "shoulderLeft"],
  ["wristLeft", "b", "gripLeft"],
  ["wristRight", "c", "gripRight"],
  ["backLeft", "b", "palmRight"],
  ["backRight", "c", "palmLeft"],
] as const;

function prepare(spacing: number) {
  const compiler = motionSession();
  const helped = { performer: "a", action: "walk" };
  const helper = { performer: "b", action: "support" };
  const second = { performer: "c", action: "support" };
  const plays = Social.supportWalk({
    helped, helper, second, approach: 0.5, hold: 2, withdraw: 0.4,
    route: {
      target: { type: "world", transform: { position: { x: 0, y: 0, z: 1.2 }, rotation } },
      steps: { lead: "left", length: 0.4, period: 0.5, swing: 0.8, lift: 0.04 },
    },
    sites: {
      helper: { shoulder: "shoulderRight", wrist: "wristLeft", back: "backLeft" },
      second: { shoulder: "shoulderLeft", wrist: "wristRight", back: "backRight" },
    },
  });
  const team = [helped, helper, second];
  const chains = Chain.together(team.map(({ performer, action }, i) => ({
    chain: Chain.subject(performer).play({ id: "stand", location, ...Everyday.stand({ hold: 0.3 }) }),
    playing: { id: action, location, ...plays[i]! },
  })));
  const performers = team.map(({ performer: id }, i) => ({
    id, location,
    source: {
      type: "spawn" as const, subject: analyticHuman({ id, location }),
      frame: { position: { x: [0, spacing, -spacing][i]!, y: 0, z: 0 }, rotation },
    },
    actions: chains[i]!.actions,
  }));
  return compiler.motion.author.prepare({
    type: "performance", id: "walk", location, performers: performers.reverse(),
  }, {
    frames: contacts.flatMap(([lead, performer, site]) => [
      { type: "site", performer: "a", path: [lead] } as const,
      { type: "site", performer, path: [site] } as const,
    ]),
  });
}

test("the three walkers share six material contacts in either seek direction", () => {
  const result = prepare(0.5);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const reader = result.value;
  const supports = reader.contacts.filter((item) => item.support?.kind === "person");
  assert.equal(supports.length, 6);
  for (const item of supports) {
    assert.equal(item.start, 0.8);
    assert.equal(item.end, 2.8);
  }
  const sample = (filmSecond: number) => {
    const read = reader.read({ filmSecond });
    if (!read.success) assert.fail(JSON.stringify(read.errors));
    const actors = read.value.performers;
    const point = (id: string, name: string) => {
      const actor = actors.find((item) => item.id === id)!;
      return actor.frames.find((item) => item.type === "site" && item.path[0] === name)!.world.translation;
    };
    if (filmSecond >= 0.8 && filmSecond < 2.8) for (const [lead, performer, site] of contacts) {
      const a = point("a", lead);
      const b = point(performer, site);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9, lead);
    }
    if (filmSecond >= 2.8) for (const actor of actors)
      assert.ok(Math.abs(actor.root.position.z - 1.2) < 1e-9);
    return actors.map(({ root, motion }) => ({ root, joints: motion?.pose.joints }));
  };
  const times = [0.4, 0.8, 1.05, 1.55, 2.05, 2.55, 2.8, 3.1];
  const forward = times.map(sample);
  assert.deepEqual(times.reverse().map(sample), forward.reverse());
});

test("a shoulder beyond the forearm's reach cannot carry the walker", () => {
  const result = prepare(1.5);
  assert.equal(result.success, false);
  assert.ok(result.errors.some((item) => item.kind === "reach"));
});
