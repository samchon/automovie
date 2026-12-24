import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanReaction as Reaction } from "./AutoMovieMotionHumanReaction";

const operations = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();

function supportOf(play: IAutoMovieMotionHumanPlay) {
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "support");
  return base.props;
}

const feet = (play: IAutoMovieMotionHumanPlay, side: AutoMovieHumanSide) =>
  (supportOf(play).contacts ?? []).filter(({ effector }) => effector.type === "foot" && effector.side === side);

test("a hop back has no foot down in the air and lands both the stated way back", () => {
  const play = Reaction.startledJumpBack(Reaction.JUMP_BACK.hop);
  assert.deepEqual(supportOf(play).flights, [{ start: "leap", end: "landed" }]);
  for (const side of ["left", "right"] as const) {
    assert.deepEqual(feet(play, side).map(({ start, end }) => [start, end]), [[undefined, "leap"], ["landed", undefined]]);
    const target = feet(play, side)[1]?.target;
    assert.ok(target !== undefined && "type" in target && target.type === "proportional");
    assert.equal(target.z?.metres, -0.35);
    assert.equal(target.toward, undefined);
  }
  assert.equal(operations(play).some((part) => part.type === "lookAt"), false);
});

test("somebody startled backs away from the thing, faces it and looks at it", () => {
  const stimulus = { kind: "prop", subject: "snake", point: "head" } as const;
  const play = Reaction.startledJumpBack({ ...Reaction.JUMP_BACK.hop, stimulus });
  const target = feet(play, "left")[1]?.target;
  assert.ok(target !== undefined && "type" in target && target.type === "proportional");
  assert.ok(target.toward !== undefined);
  assert.ok(supportOf(play).keys?.at(-1)?.facing !== undefined);
  const look = operations(play).find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt");
  assert.deepEqual(look.props.target, target.toward);
});

test("a quick step back moves one foot after the other", () => {
  const base = Reaction.startledJumpBack(Reaction.JUMP_BACK.step).binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(base.props.steps.map(({ side, leave, time }) => [side, leave, time]), [
    ["right", "leap", "landed"], ["left", "landed", "backed"],
  ]);
});

test("a hand that holds something keeps it through the fright", () => {
  const hands = operations(Reaction.startledJumpBack(Reaction.JUMP_BACK.hop)).filter((part) => part.type === "freeHand");
  assert.equal(hands.length, 4);
  assert.equal(operations(Reaction.startledJumpBack(Reaction.JUMP_BACK.hop)).some((part) => part.type === "reachArm"), false);
});

test("a confused look goes left, right and behind, with the palms up last when asked", () => {
  const order = (variant: keyof typeof Reaction.CONFUSED) => operations(Reaction.confusedLookAround(Reaction.CONFUSED[variant]))
    .flatMap((part) => part.type === "lookAt" ? [part.props.start] : []);
  assert.deepEqual(order("plain"), ["lookLeft", "lookRight", "lookBehind"]);
  assert.deepEqual(order("asking"), ["lookLeft", "lookRight", "lookBehind"]);
  const arms = (variant: keyof typeof Reaction.CONFUSED) => operations(Reaction.confusedLookAround(Reaction.CONFUSED[variant]))
    .some((part) => part.type === "reachArm" || part.type === "reachBoth");
  assert.equal(arms("plain"), false);
  assert.equal(arms("asking"), true);
  // The trunk may join only the look that the eyes and the head cannot reach.
  for (const variant of ["plain", "asking"] as const)
    assert.deepEqual(operations(Reaction.confusedLookAround(Reaction.CONFUSED[variant]))
      .flatMap((part) => part.type === "lookAt" ? [part.props.recruit] : []), ["head", "head", "trunk"]);
  const behind = Reaction.aroundAt(-105);
  assert.ok(behind.type === "proportional" && behind.of.type === "proportional");
  assert.equal(behind.of.yaw, -105);
});

test("a caught slip slides one foot and steps with the other", () => {
  const play = Reaction.wetFloorSlipAndRecover({ ...Reaction.WET_SLIPS.recover, slipFoot: "right" });
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  assert.deepEqual(base.props.steps.map(({ side, leave, time, slide }) => [side, leave, time, slide]), [
    ["right", "start", "slid", true], ["left", "slid", "caught", undefined],
  ]);
  const away = base.props.steps[0]?.target;
  assert.ok(away?.type === "proportional");
  assert.equal(away.z?.metres, 0.35);
  const leans = operations(play).flatMap((part) => part.type === "trunkLean" ? [part.props.toward] : []);
  assert.deepEqual(leans, [{ type: "heading", azimuth: 180 }, { type: "heading", azimuth: 0 }]);
});

test("a fall has the seat and both hands or forearms on the floor at one instant and to the end", () => {
  for (const brace of ["hand", "forearm"] as const) {
    const slip = Reaction.WET_SLIPS.fall;
    const play = Reaction.wetFloorSlipAndRecover({ ...slip, outcome: { ...slip.outcome, brace }, slipFoot: "left" });
    const struck = (supportOf(play).contacts ?? []).filter(({ start }) => start === "struck");
    assert.deepEqual(struck.map(({ effector, end }) => [effector.type, end]), [
      ["pelvis", undefined], [brace, undefined], [brace, undefined],
    ]);
    assert.equal(supportOf(play).ends, "seated");
    assert.deepEqual(feet(play, "left").map(({ start, end, travel }) => [start, end, travel?.type]), [
      [undefined, "slid", "glide"], ["slid", undefined, undefined],
    ]);
  }
});

test("a shape states no joint that the floor decides", () => {
  const stated = (play: IAutoMovieMotionHumanPlay) => (supportOf(play).keys ?? []).flatMap(({ posture }) =>
    typeof posture === "object" && "joints" in posture ? [Object.keys(posture.joints)] : []);
  const legs = ["leftLowerLeg", "rightLowerLeg"];
  assert.deepEqual(stated(Reaction.startledJumpBack(Reaction.JUMP_BACK.hop)), [legs, legs, legs]);
  const fall = Reaction.wetFloorSlipAndRecover({ ...Reaction.WET_SLIPS.fall, slipFoot: "left" });
  assert.deepEqual(stated(fall), [
    ["neck", ...legs], ["neck", ...legs, "leftUpperArm", "rightUpperArm"], ["neck", "rightLowerLeg"], ["neck", "rightLowerLeg"],
  ]);
});

test("both arms go round with the asked turns while the foot slides", () => {
  const arms = operations(Reaction.wetFloorSlipAndRecover({ ...Reaction.WET_SLIPS.recover, slipFoot: "left" }))
    .flatMap((part) => part.type === "reachArm" ? [part.props] : []);
  assert.deepEqual(arms.map(({ side }) => side), ["left", "right"]);
  for (const { stages } of arms) {
    const stage = stages[0];
    assert.ok(stage?.type === "trace" && stage.path.type === "circle");
    assert.equal(stage.path.turns, 1);
    assert.deepEqual([stage.start, stage.end], ["flung", "caught"]);
  }
});
