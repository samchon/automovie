import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCourt } from "./AutoMovieMotionHumanCourt";

test("the chest pass only releases holding hands and the paired catch reads that occurrence", () => {
  const at = { x: 0, y: 1.3, z: 3.45 };
  const pass = AutoMovieMotionHumanCourt.chestPass({
    prop: "ball", at, flightDuration: 0.42,
    // Distinct counts expose any permutation of the five phases.
    prepare: 1, attack: 2, follow: 3, hold: 4, relax: 5, depth: 0, pitch: 0,
    marks: {
      ready: { x: 0, y: -0.25, z: 0.25 },
      stroke: { x: 0, y: 0, z: 0.5 },
      strokeEnd: { x: 0.25, y: 0, z: 0.75 },
    },
  });
  assert.equal(pass.law.policy.decisive, "stroke");
  assert.deepEqual(pass.binding?.timing?.names, { stroke: "release" });
  assert.deepEqual(pass.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["preparation", 1], ["ready", 0], ["strokeStart", 2],
    ["stroke", 3], ["strokeEnd", 4], ["relax", 5],
  ]);
  const launch = pass.binding?.groups?.stroke?.find((op) => op.type === "custodyLaunch");
  assert.ok(launch?.type === "custodyLaunch");
  assert.equal(launch.props.holding, true);
  assert.equal(launch.props.time, "stroke");
  assert.deepEqual(launch.props.sides, ["left", "right"]);
  assert.ok(launch.props.aim.type === "target");
  assert.equal(launch.props.aim.duration, 0.42);
  const partner = { performer: "eli", action: "chest" };
  const catchPlay = AutoMovieMotionHumanCourt.stageCatch({
    partner, ball: "ball", hands: ["left", "right"], intercept: 0.42, give: 1.15,
  });
  const contact = catchPlay.binding?.operands?.catch;
  assert.ok(contact?.type === "intercept");
  assert.deepEqual(contact.props.against, partner);
  assert.deepEqual(contact.props.receiver, { type: "palms" });
  assert.equal(contact.props.after, launch.props.aim.duration);
});

test("successive dribbles meet the next push before the final held ball", () => {
  const play = AutoMovieMotionHumanCourt.dribble({
    hand: "right", count: 2, ball: "ball", contact: 0.2, period: 0.6,
    palm: { x: -0.3, y: 0, z: 0.5 }, stroke: 0.15,
  });
  const launches = play.binding?.groups?.dribble?.filter((op) => op.type === "custodyLaunch");
  assert.deepEqual(launches?.map((op) => op.props.aim), [
    { type: "rebound", time: "push2" },
    { type: "rebound", time: "held" },
  ]);
  assert.equal(play.law.policy.interrupts?.walk?.[0]?.window.start, "held");
  assert.equal(play.law.policy.interrupts?.any, undefined);
});

test("an airborne rebound can leave both hands free for the intercept", () => {
  const play = AutoMovieMotionHumanCourt.rebound({
    load: 0.15, gather: 0.2, grab: 0.48, recover: 0.3,
    at: { x: 1, y: 2, z: 1 }, depth: 58, launch: { type: "course", apex: 0.34 }, arms: "yield",
  });
  assert.deepEqual(play.law.policy.yields, ["leftArm", "rightArm", "leftHand", "rightHand"]);
  const push = play.binding?.operands?.push;
  const arc = play.binding?.groups?.jump?.[0];
  assert.ok(push?.type === "flightTakeoff" && arc?.type === "flight");
  assert.deepEqual(arc.props.launch, push.props.launch);
  assert.equal(arc.props.start, push.props.time);
  assert.equal(arc.props.end, "touchdown");
  assert.equal(play.law.policy.interrupts?.walk?.[0]?.window.start, "touchdown");
});
