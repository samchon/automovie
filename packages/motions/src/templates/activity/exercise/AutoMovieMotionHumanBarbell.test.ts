import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { BAR_ON_SHOULDERS } from "../../../internal/exercise/places/BAR_ON_SHOULDERS";
import { BAR_OVERHEAD } from "../../../internal/exercise/places/BAR_OVERHEAD";
import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanBarbell as Barbell } from "./AutoMovieMotionHumanBarbell";

const SET = {
  count: 2, pause: 0.5, tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.5, concentricDuration: 1 },
} as const;
const EASED = { ...SET, enter: 1, release: 1.2 } as const;
const BAR = { prop: "bar", grips: { left: "gripLeft", right: "gripRight" } } as const;

describe("AutoMovieMotionHumanBarbell", () => {
  test("the first thruster starts from the shoulders and the next one from overhead", () => {
    const play = Barbell.thruster({ ...EASED, load: BAR });
    const set = readExercise(play);
    // Folded elbows carry the weight on the shoulders, straight ones hold it overhead.
    assert.notEqual(elbow(set, "eccentricStart1"), 0);
    assert.equal(elbow(set, "eccentricStart2"), 0);
    assert.equal(elbow(set, "top1"), 0);
    const places = path(play);
    assert.deepEqual(places.get("eccentricStart1"), placed(BAR_ON_SHOULDERS));
    assert.deepEqual(places.get("top1"), placed(BAR_OVERHEAD));
    assert.deepEqual(places.get("eccentricStart2"), placed(BAR_OVERHEAD));
    assert.deepEqual(places.get("lowered2"), placed(BAR_ON_SHOULDERS));
    assert.deepEqual(places.get("bottom2"), placed(BAR_ON_SHOULDERS));
  });

  test("the author's depth is the bend of the knees at the bottom of a thruster", () => {
    const deep = readExercise(Barbell.thruster(SET));
    const shallow = readExercise(Barbell.thruster({ ...SET, depth: 60 }));
    assert.equal(knee(shallow, "bottom1", "left"), 60);
    assert.ok(Number(knee(deep, "bottom1", "left")) > 90);
  });

  test("a push press keeps the bar on the shoulders until the knees are straight again", () => {
    const play = Barbell.pushPress({ ...EASED, dip: 50, load: BAR });
    const set = readExercise(play);
    assert.equal(knee(set, "rising1Passed", "right"), 50);
    assert.equal(knee(set, "rising2Passed", "right"), 0);
    const places = path(play);
    assert.deepEqual(places.get("rising1Passed"), placed(BAR_ON_SHOULDERS));
    assert.deepEqual(places.get("rising2Passed"), placed(BAR_ON_SHOULDERS));
    assert.deepEqual(places.get("top"), placed(BAR_OVERHEAD));
  });

  test("an upright row turns higher under the chin than at the chest", () => {
    const arm = (to: "chest" | "chin"): unknown => {
      const { posture } = readExercise(Barbell.uprightRow({ ...SET, to })).key("top");
      assert.ok(typeof posture === "object" && "joints" in posture);
      const joint = posture.joints?.leftUpperArm;
      assert.ok(joint !== undefined && "abduction" in joint);
      return joint.abduction;
    };
    assert.ok(Number(arm("chin")) > Number(arm("chest")));
    assert.equal(arm("chest"), 90);
  });

  test("a sumo deadlift steps wide with one foot at a time and back the same way", () => {
    const set = readExercise(Barbell.sumoDeadlift({ ...EASED, stance: 2, turnout: 30, load: BAR }));
    assert.deepEqual(set.bears("start", "entering"), ["right foot"]);
    assert.deepEqual(set.bears("entering", "eccentricStart1"), ["left foot"]);
    assert.deepEqual(set.bears("eccentricStart1", "release"), ["left foot", "right foot"]);
    assert.deepEqual(set.bears("release", "leaving"), ["right foot"]);
    assert.deepEqual(set.bears("leaving", "end"), ["left foot"]);
    const wide = set.contacts.filter(({ heading }) => heading !== undefined);
    assert.deepEqual(wide.map(({ heading }) => heading), [30, -30]);
    assert.deepEqual(wide.map(({ target }) =>
      target !== undefined && "type" in target && target.type === "proportional" ? target.x?.shares?.shoulderHalfWidth : null), [2, -2]);
  });

  test("a sumo set without an entry keeps the stance it is given", () => {
    const set = readExercise(Barbell.sumoDeadlift(SET));
    assert.deepEqual(set.contacts.map(({ target }) => target), [undefined, undefined]);
  });

  test("a jerk flies off both feet, lands split and brings the front foot back first", () => {
    for (const [side, rear] of [["left", "right"], ["right", "left"]] as const) {
      const set = readExercise(Barbell.jerk({ ...EASED, side, load: BAR }));
      for (const n of [1, 2]) {
        assert.deepEqual(set.bears(`driven${n}`, `landed${n}`), []);
        assert.deepEqual(set.bears(`landed${n}`, `stepsBack${n}`), ["left foot", "right foot"]);
        assert.deepEqual(set.bears(`stepsBack${n}`, `stepsIn${n}`), [`${rear} foot`]);
        assert.deepEqual(set.bears(`stepsIn${n}`, `top${n}`), [`${side} foot`]);
        assert.deepEqual(set.bears(`top${n}`, `eccentricStart${n}`), ["left foot", "right foot"]);
      }
      const ahead = (foot: "left" | "right"): number => {
        const landing = set.contacts.find(({ effector, start }) => effector.type === "foot" && effector.side === foot && start === "landed1");
        const target = landing?.target;
        assert.ok(target !== undefined && "type" in target && target.type === "proportional");
        return target.z?.shares?.thigh ?? 0;
      };
      assert.ok(ahead(side) > 0 && ahead(rear) === -ahead(side));
      // The front knee bends more than the rear one.
      assert.ok(Number(knee(set, "landed1", "right")) > Number(knee(set, "landed1", "left")));
      assert.equal(set.key("landed1").mirrored, side === "left" ? true : undefined);
    }
  });

  test("a clean and jerk takes the seconds of the clean, of the stand and of the jerk one after another", () => {
    const set = readExercise(Barbell.cleanAndJerk({ ...EASED, side: "right", rack: 1.5, jerk: 2, load: BAR }));
    const seconds = (from: string, to: string): number => Number((set.seconds(to) - set.seconds(from)).toFixed(9));
    assert.equal(seconds("concentricStart1", "racked1"), SET.tempo.concentricDuration);
    assert.equal(seconds("racked1", "jerked1"), 1.5);
    assert.equal(seconds("jerked1", "top1"), 2);
    assert.equal(seconds("eccentricStart1", "bottom1"), SET.tempo.eccentricDuration);
    for (const n of [1, 2]) {
      assert.deepEqual(set.bears(`extended${n}`, `received${n}`), []);
      assert.deepEqual(set.bears(`received${n}`, `driven${n}`), ["left foot", "right foot"]);
      assert.deepEqual(set.bears(`driven${n}`, `landed${n}`), []);
      assert.deepEqual(set.bears(`eccentricStart${n}`, `bottom${n}`), ["left foot", "right foot"]);
    }
  });

  test("a bar in both hands leaves the floor and comes back to it, and goes back where it was taken", () => {
    const places = path(Barbell.cleanAndJerk({ ...EASED, side: "left", rack: 1, jerk: 2, load: { ...BAR, rests: 0.3 } }));
    const height = (instant: string): unknown => {
      const key = places.get(instant) as { type: string; to?: { y?: { metres?: number } } } | undefined;
      return key?.to?.y?.metres;
    };
    assert.equal(height("concentricStart1"), 0.3);
    assert.equal(height("bottom1"), 0.3);
    assert.equal(height("top1"), undefined);
    assert.deepEqual(places.get("end"), { type: "root", entity: "bar" });
  });
});

type Reading = readExercise.IReading;

function bend(set: Reading, instant: string, bone: AutoMovieHumanoidBone): unknown {
  const { posture } = set.key(instant);
  assert.ok(typeof posture === "object" && "joints" in posture);
  const joint = posture.joints?.[bone];
  assert.ok(joint !== undefined && "flexion" in joint, `${bone} has no bend at ${instant}`);
  return joint.flexion;
}

function knee(set: Reading, instant: string, side: "left" | "right"): unknown {
  return bend(set, instant, `${side}LowerLeg`);
}

function elbow(set: Reading, instant: string): unknown {
  return bend(set, instant, "leftLowerArm");
}

/** The place of the bar at each instant of its path. */
function path(play: IAutoMovieMotionHumanPlay): ReadonlyMap<string, unknown> {
  const weight = play.binding?.operands?.weight;
  assert.ok(weight?.type === "custodyMove");
  return new Map(weight.props.path.map(({ time, pose }) => [time, pose]));
}

/** The bar where the middle between its grips comes to a place. */
function placed(to: unknown): unknown {
  return {
    type: "kept", of: { type: "root", entity: "bar" }, to,
    from: {
      type: "between",
      a: { type: "site", entity: "bar", site: "gripLeft" }, b: { type: "site", entity: "bar", site: "gripRight" },
    },
  };
}
