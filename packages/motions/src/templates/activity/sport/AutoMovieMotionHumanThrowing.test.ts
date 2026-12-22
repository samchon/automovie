import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanThrowing as PublicThrowing } from "../../../index";
import { captureBody } from "../../../executable/cases/captureBody";
import { THROW_CASE_BALL } from "../../../executable/cases/THROW_CASE_BALL";
import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanThrowing } from "./AutoMovieMotionHumanThrowing";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/sport/AutoMovieMotionHumanThrowing.test.ts",
  line: 13,
  column: 3,
};

function occurrence(id: string, play: IAutoMovieMotionHumanPlay): IAutoMovieMotionPerformance.IAction {
  const [action] = AutoMovieMotionHumanChain.subject(id).play({
    ...play, id: play.name,
    location: { file: "AutoMovieMotionHumanThrowing.test.ts", line: 10, column: 20 },
  }).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return action;
}

test("the catch reads the same named launch for its clock and its two palms", (): void => {
  const pass = occurrence("server", AutoMovieMotionHumanThrowing.pass({
    side: "right", ball: "ball", deliver: 0.2, recover: 0.2, follow: 0.2,
    velocity: { x: 0, y: 1, z: 5 },
    release: { position: { x: -0.2, y: 1.2, z: 0.35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }));
  const server = pass.bindings[0];
  assert.ok(server?.type === "human");
  const launch = server.binding?.operands?.launch;
  assert.ok(launch?.type === "custodyLaunch");
  assert.deepEqual(launch.props.aim, { type: "velocity", velocity: { x: 0, y: 1, z: 5 } });
  assert.equal(launch.props.time, "release");
  assert.deepEqual(server.binding?.groups?.release, [
    { type: "handShape", props: { side: "right", shape: "flat", start: "release" } },
  ]);

  const partner = { performer: server.performer, action: pass.id };
  const caught = occurrence("receiver", AutoMovieMotionHumanThrowing.catchObject({
    partner, ball: "ball", intercept: 0.4, give: 0.3,
  }));
  const receiver = caught.bindings[0];
  assert.ok(receiver?.type === "human");
  assert.deepEqual(receiver.binding?.operands?.catch, {
    type: "intercept",
    props: {
      prop: "ball", against: partner, receiver: { type: "palms" },
      after: 0.4, start: "start", time: "contact", end: "end",
    },
  });
  assert.deepEqual(receiver.binding?.timing, {
    names: { end: "held" },
    phases: [
      {
        name: "approach", fixed: true, event: false,
        length: { type: "operation", operation: { type: "input", name: "catch" }, end: "caught" },
      },
      { name: "contact", length: 0.3, fixed: true },
    ],
  });
});

test("one hand receives a launched apple and a worn pocket receives a grounder", (): void => {
  const partner = { performer: "picker", action: "ky-throw" };
  const catchAction = occurrence("receiver", AutoMovieMotionHumanThrowing.catchObject({
    partner, hand: "right", ball: "apple", intercept: 0.5, give: 1.15,
  }));
  const binding = catchAction.bindings[0];
  assert.ok(binding?.type === "human");
  const grip = binding.binding?.operands?.catch;
  assert.ok(grip?.type === "intercept");
  assert.deepEqual(grip.props.against, partner);
  assert.equal(grip.props.after, 0.5);
  assert.deepEqual(grip.props.receiver, { type: "grip", side: "right" });

  const hit = { performer: "batter", action: "hit" };
  const fielder = occurrence("fielder", AutoMovieMotionHumanThrowing.fieldGrounder({
    side: "left", set: 0.6, hold: 1.8, relax: 0.5, knee: 55, pitch: 30,
    grounder: { partner: hit, ball: "baseball", glove: "fielder-glove", after: 0.47 },
  }));
  const field = fielder.bindings[0];
  assert.ok(field?.type === "human");
  const receive = field.binding?.operands?.receive;
  assert.ok(receive?.type === "intercept");
  assert.equal(receive.props.time, "ready");
  assert.equal(receive.props.after, 0.47);
  assert.deepEqual(receive.props.against, hit);
  assert.deepEqual(receive.props.receiver, {
    type: "pocket", side: "left",
    target: { type: "worn", prop: "fielder-glove", site: "pocket" },
  });
});

test("one crossing request drives both the approach clock and the receiver", () => {
  const partner = { performer: "a", action: "delivery" };
  const intercept = { type: "crossing", point: { x: 0, y: 1.25, z: 3 } } as const;
  for (const receiver of [{ hand: "left" }, {}] as const) {
    const action = occurrence("b", AutoMovieMotionHumanThrowing.catchObject({
      ball: "ball", give: 0.2, partner, intercept, ...receiver,
    }));
    const row = action.bindings[0];
    assert.ok(row?.type === "human");
    const take = row.binding?.operands?.catch;
    assert.ok(take?.type === "intercept");
    assert.deepEqual(take.props.against, partner);
    assert.deepEqual(take.props.after, intercept);
    assert.deepEqual(row.binding?.timing?.phases[0]?.length, {
      type: "operation", operation: { type: "input", name: "catch" }, end: "caught",
    });
    assert.equal(row.binding?.timing?.phases[1]?.length, 0.2);
  }
});

test("fieldGrounder prepares bare-hand and gloved crouch receptions through the public SDK and refuses invalid requests", (): void => {
  const compiler = motionSession();
  const ball: IAutoMovieMotionPerformance.IProp = {
    ...THROW_CASE_BALL,
    id: "baseball",
    held: { subject: "batter", side: "right", site: "grip" },
  };
  const body = captureBody("m-average", location);
  const batter: IAutoMovieMotionPerformance.IPerformer = {
    id: "batter",
    location,
    source: {
      type: "spawn",
      subject: body,
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    actions: AutoMovieMotionHumanChain.subject("batter").play({
      id: "pass",
      location,
      ...PublicThrowing.pass({
        side: "right",
        ball: "baseball",
        deliver: 0.65,
        recover: 0.4,
        follow: 0.08,
        velocity: { x: 0, y: -0.5, z: 5 },
        release: {
          position: { x: -0.22, y: 1.35, z: 0.38 },
          rotation: AutoMovieGeometryTransform.facing(
            { x: 0, y: 0, z: 0 },
            { x: 0, y: 0, z: 1 },
            { x: 0, y: 1, z: 0 },
          ).rotation,
        },
      }),
    }).actions,
  };
  const barePlay = PublicThrowing.fieldGrounder({
    side: "left",
    set: 0.95,
    hold: 0.8,
    relax: 0.5,
    knee: 55,
    pitch: 30,
    grounder: { partner: { performer: "batter", action: "pass" }, ball: "baseball", after: 0.3 },
  });
  const bareReceive = barePlay.binding?.operands?.receive;
  assert.ok(bareReceive?.type === "intercept");
  assert.deepEqual(bareReceive.props.receiver, { type: "grip", side: "left" });

  const bareCompiled = compiler.motion.author.prepare({
    type: "performance",
    id: "grounder-bare",
    location,
    props: [ball],
    performers: [
      batter,
      {
        id: "fielder",
        location,
        source: {
          type: "spawn",
          subject: body,
          frame: { position: { x: -0.22, y: 0, z: 2.25 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        },
        actions: AutoMovieMotionHumanChain.subject("fielder").play({
          id: "fieldGrounder",
          location,
          ...barePlay,
        }).actions,
      },
    ],
  });
  if (!bareCompiled.success) assert.fail(JSON.stringify(bareCompiled.errors));
  const reader = bareCompiled.value;
  const fielderAction = reader.actions.find((a) => a.performer === "fielder");
  assert.ok(fielderAction);
  const ready = reader.events.find((e) => e.performer === "fielder" && e.name === "ready");
  const relax = reader.events.find((e) => e.performer === "fielder" && e.name === "relax");
  assert.ok(ready && relax && ready.filmSecond < relax.filmSecond);
  const startHips = readPerformance(reader, fielderAction.interval.start).performers.find((p) => p.id === "fielder")!.root.position.y;
  const readyHips = readPerformance(reader, ready.filmSecond).performers.find((p) => p.id === "fielder")!.root.position.y;
  assert.ok(readyHips < startHips);

  const missingGlove = compiler.motion.author.prepare({
    type: "performance",
    id: "grounder-gloved-missing",
    location,
    props: [ball],
    performers: [
      batter,
      humanPerformer(location, "fielder", [
        PublicThrowing.fieldGrounder({
          side: "left",
          set: 0.6,
          hold: 0.8,
          relax: 0.5,
          knee: 55,
          pitch: 30,
          grounder: {
            partner: { performer: "batter", action: "pass" },
            ball: "baseball",
            glove: "missing-glove",
            after: 0.3,
          },
        }),
      ]),
    ],
  });
  assert.equal(missingGlove.success, false);
  assert.ok(missingGlove.errors.length > 0);

  const badTiming = compiler.motion.author.prepare({
    type: "performance",
    id: "grounder-bad-timing",
    location,
    performers: [
      humanPerformer(location, "fielder", [
        PublicThrowing.fieldGrounder({
          side: "left",
          set: -0.2,
          hold: 0.5,
          relax: 0.5,
          knee: 55,
          pitch: 30,
          grounder: { partner: { performer: "batter", action: "pass" }, ball: "baseball", after: 0.3 },
        }),
      ]),
    ],
  });
  assert.equal(badTiming.success, false);
  assert.ok(badTiming.errors.length > 0);
});
