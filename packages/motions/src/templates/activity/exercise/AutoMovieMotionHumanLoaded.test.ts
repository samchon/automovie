import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanLoaded as Loaded } from "./AutoMovieMotionHumanLoaded";

const TEMPO = { eccentricDuration: 1, bottomPauseDuration: 0.25, concentricDuration: 0.8 } as const;
const SET = { count: 2, pause: 0.5, enter: 1, tempo: TEMPO } as const;
const SLAM = { ...SET, ball: "ball", slam: 0.3, rebound: 0.6 } as const;
const UP_AND_DOWN = { ...SET, tempo: { ...TEMPO, eccentricDuration: 6, concentricDuration: 5 }, weight: "bell" } as const;
const ROUTE = {
  target: { type: "world", transform: { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
} as const;
const PAIR = { props: { left: "bellLeft", right: "bellRight" } } as const;

describe("AutoMovieMotionHumanLoaded", () => {
  test("a farmer's carry walks its route with one weight on each arm", () => {
    const play = Loaded.farmersCarry({ load: PAIR, route: ROUTE, seconds: 5, hold: 1 });
    assert.equal(play.name, "farmersCarry");
    const route = play.binding?.operands?.route;
    assert.ok(route?.type === "travel");
    assert.deepEqual(route.props.target, ROUTE.target);
    const load = play.binding?.groups?.load ?? [];
    assert.deepEqual(load.flatMap((operand) => operand.type === "custodyCarry" ? [[operand.props.prop, operand.props.sides]] : []),
      [["bellLeft", ["left"]], ["bellRight", ["right"]]]);
    assert.deepEqual(load.flatMap((operand) => operand.type === "reachArm" ? [operand.props.side] : []), ["left", "right"]);
  });

  test("a farmer's carry lets the arms out by the stated degrees and by 5 without them", () => {
    const reaches = (aside?: number): string => JSON.stringify(
      Loaded.farmersCarry({ load: PAIR, route: ROUTE, seconds: 5, hold: 1, ...(aside === undefined ? {} : { aside }) }).binding?.groups?.load,
    );
    assert.equal(reaches(), reaches(5));
    assert.notEqual(reaches(), reaches(20));
  });

  test("a slam throws in its own seconds and catches the ball where the next repetition starts", () => {
    const play = Loaded.medicineBallSlam({ ...SLAM, release: 1 });
    const set = readExercise(play);
    close(set.seconds("overhead1") - set.seconds("concentricStart1"), TEMPO.concentricDuration);
    close(set.seconds("thrown1") - set.seconds("overhead1"), 0.3);
    close(set.seconds("top1") - set.seconds("thrown1"), 0.6);
    assert.deepEqual(launches(play).map(({ start, time, aim }) => [start, time, aim]), [
      [undefined, "thrown1", { type: "rebound", time: "top1" }],
      ["top1", "thrown2", { type: "rebound", time: "top2" }],
    ]);
  });

  test("the last ball of a set that states its speed goes straight down and is not caught", () => {
    const play = Loaded.medicineBallSlam({ ...SLAM, leaves: 9 });
    readExercise(play);
    assert.deepEqual(launches(play).map(({ aim }) => aim.type), ["rebound", "velocity"]);
    const [, last] = launches(play);
    assert.ok(last !== undefined && last.aim.type === "velocity");
    assert.deepEqual(last.aim.velocity, { x: 0, y: -9, z: 0 });
  });

  test("both arms hold the ball in every position and go back only when the set is left", () => {
    for (const [release, back] of [[1, "end"], [undefined, undefined]] as const) {
      const play = Loaded.medicineBallSlam({ ...SLAM, ...(release === undefined ? {} : { release }) });
      const set = readExercise(play);
      const both = arms(play, "ball");
      assert.deepEqual(both.map(({ side }) => side), ["left", "right"]);
      for (const arm of both) {
        assert.equal(arm.back, back);
        const starts = arm.stages.map(({ start }) => set.seconds(String(start)));
        assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
        for (const instant of ["bottom1", "overhead1", "thrown1", "top1", "bottom2", "overhead2", "thrown2", "top2"])
          assert.ok(arm.stages.some(({ start }) => start === instant), `no place at ${instant}`);
      }
    }
  });

  test("a slam rises on the balls of the feet until the throw and bends the knees by the stated depth", () => {
    const set = readExercise(Loaded.medicineBallSlam({ ...SLAM, depth: 80 }));
    const toes = set.contacts.filter(({ effector }) => effector.type === "foot" && effector.point === "ball");
    assert.deepEqual(toes.map(({ start, end }) => [start, end]), [["risen1", "thrown1"], ["risen2", "thrown2"], ["risen1", "thrown1"], ["risen2", "thrown2"]]);
    for (const instant of ["bottom1", "thrown1"]) assert.equal(joint(set, instant, "leftLowerLeg"), 80);
    assert.equal(joint(readExercise(Loaded.medicineBallSlam(SLAM)), "bottom1", "leftLowerLeg"), 60);
  });

  test("a get-up passes from the back to one foot and returns through the same supports", () => {
    const set = readExercise(Loaded.turkishGetUp({ ...UP_AND_DOWN, side: "right", release: 1 }));
    const up = [
      ["concentricStart2", "propped2", ["left foot", "pelvis", "right foot"]],
      ["propped2", "bridged2", ["left foot", "left hand", "right foot"]],
      ["bridged2", "knelt2", ["left hand", "right foot"]],
      ["knelt2", "rose2", ["left knee", "right foot"]],
      ["rose2", "top2", ["right foot"]],
      ["top2", "eccentricStart2", ["left foot", "right foot"]],
    ] as const;
    const down = ["eccentricStart2", "lowered2", "handed2", "swept2", "sat2", "bottom2"];
    for (const [from, to, parts] of up) assert.deepEqual(set.bears(from, to), parts, `${from} to ${to}`);
    [4, 3, 2, 1, 0].forEach((stage, i) =>
      assert.deepEqual(set.bears(down[i]!, down[i + 1]!), up[stage]![2], `${down[i]} to ${down[i + 1]}`));
    assert.deepEqual(set.bears("bottom1", "concentricStart2"), ["back", "left foot", "pelvis", "right foot"]);
    // Both legs lie as they were while the set is entered and left.
    assert.deepEqual([set.bears("start", "entering"), set.bears("leaving", "end")], [["back", "pelvis"], ["back", "pelvis"]]);
  });

  test("a get-up without a pause at the top never sets the free foot down", () => {
    const set = readExercise(Loaded.turkishGetUp({ ...UP_AND_DOWN, pause: 0, side: "right" }));
    assert.deepEqual(set.bears("rose1", "top1"), ["right foot"]);
    assert.deepEqual(set.bears("top1", "lowered1"), ["right foot"]);
  });

  test("the arm of the stated side holds the weight up from the first position to the last", () => {
    for (const side of ["left", "right"] as const) {
      const play = Loaded.turkishGetUp({ ...UP_AND_DOWN, side });
      const [arm, ...others] = arms(play, "arm");
      assert.deepEqual([arm?.side, others.length, arm?.back], [side, 0, undefined]);
      assert.deepEqual(arm?.stages.map(({ start, end }) => [start, end]), [["concentricStart1", "end"]]);
      const weight = play.binding?.operands?.weight;
      assert.ok(weight?.type === "custodyCarry");
      assert.deepEqual([weight.props.prop, weight.props.sides], ["bell", [side]]);
      const set = readExercise(play);
      assert.deepEqual(set.bears("rose1", "top1"), [`${side} foot`]);
      assert.equal(set.key("knelt1").mirrored, side === "left" ? true : undefined);
    }
    // An empty hand goes up alike.
    const { weight: _, ...empty } = UP_AND_DOWN;
    const play = Loaded.turkishGetUp({ ...empty, side: "right", release: 1 });
    assert.equal(play.binding?.operands?.weight, undefined);
    assert.equal(arms(play, "arm")[0]?.back, "end");
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

function launches(play: IAutoMovieMotionHumanPlay) {
  return (play.binding?.groups?.ball ?? []).flatMap((operand) => operand.type === "custodyLaunch" ? [operand.props] : []);
}

function arms(play: IAutoMovieMotionHumanPlay, group: string) {
  return (play.binding?.groups?.[group] ?? []).flatMap((operand) => operand.type === "reachArm" ? [operand.props] : []);
}

function joint(set: readExercise.IReading, instant: string, bone: "leftLowerLeg"): number {
  const { posture } = set.key(instant);
  assert.ok(typeof posture === "object" && "joints" in posture);
  const shape = posture.joints?.[bone];
  assert.ok(shape !== undefined && "flexion" in shape && typeof shape.flexion === "number", `${bone} has no angle at ${instant}`);
  return shape.flexion;
}
