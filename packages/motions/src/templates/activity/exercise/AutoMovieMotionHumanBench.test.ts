import type { AutoMovieHumanoidBone, IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanBench as Bench } from "./AutoMovieMotionHumanBench";

const SET = {
  count: 2, pause: 0.5, tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.5, concentricDuration: 1 },
  on: { type: "site", entity: "bench", site: "surface" },
} as const;
const EASED = { ...SET, enter: 1, release: 1.2 } as const;
const BAR = { prop: "bar", grips: { left: "gripLeft", right: "gripRight" } } as const;
const PAIR = { props: { left: "one", right: "other" } } as const;
const LYING = ["back", "left foot", "pelvis", "right foot"];
const SEATED = ["left foot", "pelvis", "right foot"];

describe("AutoMovieMotionHumanBench", () => {
  test("the body lies at the slope of the pad and the arms still stand upright at the top", () => {
    for (const incline of [0, 30, 60]) {
      for (const play of [Bench.inclinePress({ ...SET, incline }), Bench.dumbbellPress({ ...SET, incline }), Bench.chestFly({ ...SET, incline })]) {
        const set = readExercise(play);
        const pitch = tipped(set, "top1");
        assert.equal(pitch, incline - 90, play.name);
        // The arm's angle against the trunk and the trunk's against plumb make up half a turn.
        assert.equal(Number(joint(set, "top1", "leftUpperArm", "flexion")) - pitch, 180, play.name);
      }
    }
  });

  test("an incline press leans back by 45 degrees and a dumbbell press lies level unless told otherwise", () => {
    assert.equal(tipped(readExercise(Bench.inclinePress(SET)), "bottom1"), -45);
    assert.equal(tipped(readExercise(Bench.dumbbellPress(SET)), "bottom1"), -90);
  });

  test("the back comes onto the pad after the entry and leaves it before the end", () => {
    for (const play of [
      Bench.inclinePress(EASED), Bench.dumbbellPress(EASED), Bench.chestFly(EASED), Bench.pullover(EASED), Bench.lyingTricepsExtension(EASED),
    ]) {
      const set = readExercise(play);
      assert.deepEqual(set.bears("start", "eccentricStart1"), SEATED, play.name);
      assert.deepEqual(set.bears("eccentricStart1", "bottom1"), LYING, play.name);
      assert.deepEqual(set.bears("concentricStart2", "top2"), LYING, play.name);
      assert.deepEqual(set.bears("release", "end"), SEATED, play.name);
      assert.deepEqual(set.contacts.find(({ effector }) => effector.type === "back")?.target, SET.on, play.name);
    }
  });

  test("a set without an entry and a release is lain through", () => {
    const set = readExercise(Bench.chestFly(SET));
    assert.deepEqual(set.bears("start", "bottom1"), LYING);
    assert.deepEqual(set.bears("concentricStart2", "end"), LYING);
  });

  test("a share of the range takes the arms and the bar the same share of their way", () => {
    const whole = Bench.inclinePress({ ...EASED, load: BAR });
    const half = Bench.inclinePress({ ...EASED, range: 0.5, load: BAR });
    const elbow = (play: IAutoMovieMotionHumanPlay): number => Number(joint(readExercise(play), "bottom1", "leftLowerArm", "flexion"));
    assert.equal(elbow(half) * 2, elbow(whole));
    assert.deepEqual([lowered(whole), lowered(half)], [1, 0.5]);
    assert.equal(joint(readExercise(Bench.chestFly({ ...SET, range: 0.5 })), "bottom1", "leftUpperArm", "abduction"), 45);
  });

  test("a bar in both hands has a way of its own and goes back where it was taken; a pair rides the hands", () => {
    const places = path(Bench.inclinePress({ ...EASED, load: BAR }));
    assert.notDeepEqual(places.get("bottom1"), places.get("top1"));
    assert.deepEqual(places.get("concentricStart1"), places.get("bottom1"));
    assert.deepEqual(places.get("end"), { type: "root", entity: "bar" });
    assert.equal(Bench.dumbbellPress({ ...EASED, load: PAIR }).binding?.operands?.weight, undefined);
  });

  test("a fly and a pullover keep the elbows and a triceps extension keeps the upper arms", () => {
    for (const play of [Bench.chestFly(SET), Bench.pullover(SET)]) {
      const set = readExercise(play);
      const elbow = joint(set, "top1", "leftLowerArm", "flexion");
      assert.ok(Number(elbow) > 0, play.name);
      assert.equal(joint(set, "bottom1", "leftLowerArm", "flexion"), elbow, play.name);
      assert.notEqual(joint(set, "bottom1", "leftUpperArm", "flexion"), joint(set, "top1", "leftUpperArm", "flexion"), play.name);
    }
    const extension = readExercise(Bench.lyingTricepsExtension(SET));
    assert.equal(joint(extension, "bottom1", "leftUpperArm", "flexion"), 90);
    assert.equal(joint(extension, "top1", "leftUpperArm", "flexion"), 90);
    assert.equal(joint(extension, "top1", "leftLowerArm", "flexion"), 0);
    assert.ok(Number(joint(extension, "bottom1", "leftLowerArm", "flexion")) > 90);
  });

  test("a supported row stands on the foot of the arm that rows, with the other hand and knee on the pad", () => {
    for (const [side, other] of [["left", "right"], ["right", "left"]] as const) {
      const set = readExercise(Bench.supportedRow({ ...EASED, side, lift: 0.05, load: { prop: "one", hand: side } }));
      assert.deepEqual(set.bears("start", "entering"), ["left foot", "right foot"]);
      assert.deepEqual(set.bears("entering", "concentricStart1"), [`${side} foot`, `${other} hand`].sort());
      const leaning = [`${side} foot`, `${other} hand`, `${other} knee`].sort();
      assert.deepEqual(set.bears("concentricStart1", "top1"), leaning);
      assert.deepEqual(set.bears("eccentricStart2", "bottom2"), leaning);
      assert.deepEqual(set.bears("release", "leaving"), [`${side} foot`, `${other} hand`].sort());
      assert.deepEqual(set.bears("leaving", "end"), ["left foot", "right foot"]);
      assert.equal(set.key("top1").mirrored, side === "left" ? true : undefined);
      // The hand is ahead of the pad's middle by as much as the knee is behind it.
      const ahead = (type: "hand" | "knee"): number => {
        const target = set.contacts.find(({ effector }) => effector.type === type)?.target;
        assert.ok(target !== undefined && "type" in target && target.type === "proportional");
        return target.z?.shares?.shoulderHeight ?? 0;
      };
      assert.ok(ahead("hand") > 0);
      assert.equal(ahead("knee"), -ahead("hand"));
    }
  });
});

type Reading = readExercise.IReading;

function tipped(set: Reading, instant: string): number {
  const { posture } = set.key(instant);
  assert.ok(typeof posture === "object" && "pitch" in posture && typeof posture.pitch === "number");
  return posture.pitch;
}

function joint(set: Reading, instant: string, bone: AutoMovieHumanoidBone, axis: "flexion" | "abduction"): unknown {
  const { posture } = set.key(instant);
  assert.ok(typeof posture === "object" && "joints" in posture);
  const shape = posture.joints?.[bone];
  assert.ok(shape !== undefined && "flexion" in shape, `${bone} has no angle at ${instant}`);
  return shape[axis];
}

/** The place of the bar at each instant of its path. */
function path(play: IAutoMovieMotionHumanPlay): ReadonlyMap<string, unknown> {
  const weight = play.binding?.operands?.weight;
  assert.ok(weight?.type === "custodyMove");
  return new Map(weight.props.path.map(({ time, pose }) => [time, pose]));
}

/** The share of the way down to the chest at which the bar turns. */
function lowered(play: IAutoMovieMotionHumanPlay): unknown {
  const pose = path(play).get("bottom1") as { to?: IAutoMovieMotionFrameTarget } | undefined;
  assert.ok(pose?.to !== undefined && "type" in pose.to && pose.to.type === "between");
  return pose.to.share;
}
