import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanEveryday as Everyday } from "./AutoMovieMotionHumanEveryday";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts",
  line: 13,
  column: 3,
};

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation } };
}

function admit(play: IAutoMovieMotionHumanPlay): void {
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

test("a shoulder glance recruits the trunk while an ordinary look defaults to the binocular field", () => {
  const target = world({ x: 1.5, y: 1.6, z: -0.2 });
  const ordinary = Everyday.look({ target, rise: 0.4, hold: 0.7, fall: 0.4 });
  const glance = Everyday.overShoulderGlance({ target, rise: 0.4, hold: 0.7, fall: 0.4 });
  const ordinaryLook = ordinary.binding?.groups?.layers?.[0];
  const glanceLook = glance.binding?.groups?.layers?.[0];
  assert.ok(ordinaryLook?.type === "lookAt" && glanceLook?.type === "lookAt");
  assert.equal(ordinaryLook.props.field, 60);
  assert.equal(ordinaryLook.props.recruit, undefined);
  assert.equal(glanceLook.props.recruit, "trunk");
  assert.equal(ordinary.law.policy?.decisive, "settled");
  assert.equal(glance.law.policy?.decisive, "settled");
  assert.deepEqual(ordinary.binding?.timing?.names, { dwell: "settled" });
  assert.deepEqual(glance.binding?.timing?.names, { dwell: "settled" });
  admit(ordinary);
  admit(glance);
  const prepared = motionSession().motion.author.prepare({
    type: "performance",
    id: "everyday-look-settled",
    location,
    performers: [
      humanPerformer(location, "a", [
        Everyday.look({ target: world({ x: 0.4, y: 1.55, z: 2 }), rise: 0.4, hold: 0.7, fall: 0.4 }),
        glance,
      ]),
    ],
  });
  assert.equal(prepared.success, true, prepared.success ? undefined : JSON.stringify(prepared.errors));
});

test("seatedHold shares one turn and return across trunk, gaze and tilt and refuses a standing entry", () => {
  const play = Everyday.seatedHold({
    rise: 0.4,
    hold: 0.8,
    fall: 0.5,
    yaw: 12,
    tilt: 6,
    gaze: world({ x: 0.4, y: 1.55, z: 2 }),
  });
  assert.equal(play.law.policy?.decisive, "settled");
  assert.deepEqual(
    play.binding?.timing?.phases.map(({ name, length }) => ({ name, length })),
    [
      { name: "turn", length: 0.4 },
      { name: "settled", length: 0.8 },
      { name: "relax", length: 0.5 },
    ],
  );
  assert.deepEqual(
    play.binding?.groups?.layers?.map((op) => op.type),
    ["trunkTurn", "lookAt", "lookTilt"],
  );
  const standing = motionSession().motion.author.prepare({
    type: "performance",
    id: "seated-hold-from-standing",
    location,
    performers: [humanPerformer(location, "a", [play])],
  });
  assert.equal(standing.success, false);
  assert.ok(standing.errors.length > 0);
});

describe("everyday leanOn", () => {
  test("declares both planted feet, the named fixture bearing window and standing exit", () => {
    const cases: readonly {
      name: string;
      effector: Everyday.ILeanOn["effector"];
      angle: number;
      expectedPitch: number;
    }[] = [
      { name: "wall", effector: { type: "back" }, angle: 8, expectedPitch: -8 },
      { name: "counter", effector: { type: "forearm", side: "left" }, angle: 15, expectedPitch: 15 },
      { name: "rail", effector: { type: "forearm", side: "right" }, angle: 13, expectedPitch: 13 },
    ];
    for (const item of cases) {
      const target: IAutoMovieMotionFrameTarget = { type: "site", entity: item.name, site: "rest" };
      const play = Everyday.leanOn({
        effector: item.effector,
        target,
        angle: item.angle,
        approach: 0.75,
        hold: 1.25,
        recovery: 1,
      });
      assert.equal(play.law.policy?.decisive, "contact");
      assert.deepEqual(play.law.policy?.interrupts?.stand?.[0]?.window, { start: 1, end: 1 });
      const support = play.binding?.operands?.support;
      assert.ok(support?.type === "support");
      assert.equal(support.props.ends, "standing");
      assert.equal(support.props.balance, "static");
      const contacts = support.props.contacts ?? [];
      assert.equal(contacts.length, 3);
      assert.deepEqual(contacts[2], {
        effector: item.effector,
        target,
        start: "contact",
        end: "release",
      });
      const leanKey = support.props.keys?.find((key) => key.time === "contact");
      assert.ok(leanKey && typeof leanKey.posture === "object" && "pitch" in leanKey.posture);
      assert.equal(leanKey.posture.pitch, item.expectedPitch);
      admit(play);
    }
  });
});

describe("everyday patSurface", () => {
  test("repeats open-palm strokes with the selected hand, count, cycleSeconds and hold", () => {
    const above = world({ x: 0, y: 1.2, z: 0.45 });
    const target = world({ x: 0, y: 1.2, z: 0.35 });
    const right = Everyday.patSurface({
      hand: "right",
      above,
      target,
      count: 2,
      cycleSeconds: 0.4,
      hold: 0.25,
    });
    const left = Everyday.patSurface({
      hand: "left",
      above,
      target,
      count: 4,
      cycleSeconds: 0.4,
      hold: 0.5,
    });
    const opRight = right.binding?.groups?.layers?.[0];
    const opLeft = left.binding?.groups?.layers?.[0];
    assert.ok(opRight?.type === "of" && opLeft?.type === "of");
    assert.equal(opRight.props.count, 2);
    assert.equal(opRight.props.firstEvent, "ready");
    assert.equal(opLeft.props.count, 4);
    assert.equal(right.binding?.timing?.phases[1]?.length, 0.25);
    assert.equal(left.binding?.timing?.phases[1]?.length, 0.5);
    assert.equal(opRight.props.stroke.type, "between");
    if (opRight.props.stroke.type === "between") {
      assert.deepEqual(opRight.props.stroke.to.effector, { type: "hand", side: "right", surface: "palm" });
    }
    if (opLeft.props.stroke.type === "between") {
      assert.deepEqual(opLeft.props.stroke.to.effector, { type: "hand", side: "left", surface: "palm" });
    }
    admit(right);
    admit(left);
  });
});

describe("everyday typeText", () => {
  test("binds one typing operand for the clock and preserves pauseAfter", () => {
    const plain = Everyday.typeText({ keyboard: "board", text: "hi" });
    const paused = Everyday.typeText({
      keyboard: "board",
      text: "hi",
      pauseAfter: { key: 1, duration: 0.5 },
    });
    assert.deepEqual(plain.binding?.operands?.keys, {
      type: "typing",
      props: { keyboard: "board", text: "hi", start: "start" },
    });
    assert.deepEqual(paused.binding?.operands?.keys, {
      type: "typing",
      props: { keyboard: "board", text: "hi", pauseAfter: { key: 1, duration: 0.5 }, start: "start" },
    });
    assert.deepEqual(plain.binding?.timing?.names, { end: "relax" });
    admit(plain);
    admit(paused);
  });
});

describe("everyday swipeTouchscreen", () => {
  test("stages approach, touchIn, touchOut and withdrawn around the screen share", () => {
    const play = Everyday.swipeTouchscreen({
      prop: "screen",
      screen: "glass",
      hand: "right",
      from: 0.2,
      to: -0.2,
      approach: 0.5,
      duration: 0.4,
      withdraw: 0.5,
    });
    assert.equal(play.law.policy?.decisive, "touchIn");
    assert.deepEqual(
      play.binding?.timing?.phases.map(({ name, length }) => ({ name, length })),
      [
        { name: "approach", length: 0.5 },
        { name: "touchIn", length: 0.4 },
        { name: "touchOut", length: 0.5 },
        { name: "withdrawn", length: 0 },
      ],
    );
    const swipe = play.binding?.groups?.layers?.[0];
    assert.ok(swipe?.type === "traceSwipe");
    assert.deepEqual(swipe.props, {
      at: ["touchIn", "touchOut"],
      travel: ["approach", "withdrawn"],
      side: "right",
      screen: { type: "site", entity: "screen", site: "glass" },
      from: 0.2,
      to: -0.2,
    });
    admit(play);
  });
});
