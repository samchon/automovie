import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnastics,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanGymnastics } from "./AutoMovieMotionHumanGymnastics";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/activity/sport/AutoMovieMotionHumanGymnastics.tumble.test.ts",
  line: 16,
  column: 3,
};

/** A tumbling form with the contact windows its cue order implies, in seconds. */
interface ICourse {
  params: IAutoMovieMotionHumanGymnastics.Tumble;
  end: number;
  decisive: string;
  palms: Record<"leftHand" | "rightHand", readonly [number, number]>;
  takeoff: Record<"leftFoot" | "rightFoot", number>;
  landing: Record<"leftFoot" | "rightFoot", number>;
  flights: readonly (readonly [number, number])[];
}

/** A station at `left` metres to the athlete's left, `forward` ahead and `up` above the floor, turned `yaw` degrees. */
function mark(left: number, forward: number, yaw: number = 0, up: number = 0): IAutoMovieMotionFrameTarget {
  const half: number = (yaw * Math.PI) / 360;
  return {
    type: "world",
    transform: {
      position: { x: left, y: up, z: forward },
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
  };
}

/** A keyed body pose with both upper arms raised `arm` degrees. */
function posture(pitch: number, roll: number, yaw: number, arm: number = 0): IAutoMovieMotionHumanExerciseKey.IKey {
  return {
    pitch, roll, yaw, lift: 0,
    joints: arm === 0 ? {} : { leftUpperArm: [arm, 0, 0], rightUpperArm: [arm, 0, 0] },
  };
}

/** The handstand's fold onto the hands, the supporting leg kept under the hips. */
function folded(leg: "leftUpperLeg" | "rightUpperLeg", yaw: number): IAutoMovieMotionHumanExerciseKey.IKey {
  const key: IAutoMovieMotionHumanExerciseKey.IKey = posture(120, 0, yaw, 120);
  return { ...key, joints: { ...key.joints, [leg]: [120, 0, 0] } };
}

const straight: IAutoMovieMotionHumanExerciseKey.IKey = posture(0, 0, 0);
const floor: IAutoMovieMotionHumanGymnastics.IContactCourse = {
  hands: { left: mark(0.18, 0.95), right: mark(-0.18, 0.95) },
  feet: { left: mark(0.13, 2.2), right: mark(-0.13, 2.2) },
  kick: { seconds: 0.3, posture: posture(35, 0, 0, 80) },
  handsDown: { seconds: 0.32, posture: folded("rightUpperLeg", 0) },
  inverted: { seconds: 0.3, posture: posture(180, 0, 0, 180) },
  feetDown: { seconds: 0.52, posture: straight },
  relax: { seconds: 0.36, posture: straight },
};
const release: IAutoMovieMotionHumanGymnastics.IBeat = { seconds: 0.16, posture: posture(225, 0, 0, 155) };
const level: IAutoMovieMotionHumanGymnastics.IContactCourse = {
  hands: { left: mark(-1.02, 0), right: mark(-0.68, 0) },
  feet: { left: mark(-1.48, 0), right: mark(-1.74, 0) },
  kick: { seconds: 0.25, posture: posture(35, 35, 0, 80) },
  handsDown: { seconds: 0.25, posture: folded("rightUpperLeg", -90) },
  inverted: { seconds: 0.25, posture: posture(180, 0, -180, 180) },
  feetDown: { seconds: 0.25, posture: posture(0, 0, -360) },
  relax: { seconds: 0.25, posture: posture(0, 0, -360) },
};

const courses: Record<IAutoMovieMotionHumanGymnastics.Tumble["kind"], ICourse> = {
  cartwheel: {
    params: {
      ...level,
      kind: "cartwheel",
      lead: "right",
      firstHandUp: { seconds: 0.25, posture: posture(180, 58, -180, 142) },
      firstFootDown: { seconds: 0.25, posture: folded("leftUpperLeg", -270) },
    },
    end: 1.75,
    decisive: "inverted",
    palms: { rightHand: [0.5, 1], leftHand: [0.75, 1.25] },
    takeoff: { rightFoot: 0.5, leftFoot: 0.25 },
    landing: { leftFoot: 1.25, rightFoot: 1.5 },
    flights: [],
  },
  roundOff: {
    params: {
      ...floor,
      kind: "roundOff",
      lead: "right",
      feet: { left: mark(-0.13, 2.2, 180), right: mark(0.13, 2.2, 180) },
      feetDown: { seconds: 0.52, posture: posture(0, 0, 180) },
      relax: { seconds: 0.36, posture: posture(0, 0, 180) },
      release,
    },
    end: 1.96,
    decisive: "feetDown",
    palms: { rightHand: [0.62, 1.08], leftHand: [0.92, 1.08] },
    takeoff: { rightFoot: 0.62, leftFoot: 0.3 },
    landing: { leftFoot: 1.6, rightFoot: 1.6 },
    flights: [[1.08, 1.6]],
  },
  frontHandspring: {
    params: { ...floor, kind: "frontHandspring", lead: "right", release },
    end: 1.96,
    decisive: "feetDown",
    palms: { rightHand: [0.62, 1.08], leftHand: [0.62, 1.08] },
    takeoff: { rightFoot: 0.62, leftFoot: 0.3 },
    landing: { leftFoot: 1.6, rightFoot: 1.6 },
    flights: [[1.08, 1.6]],
  },
  handspringVault: {
    params: {
      kind: "handspringVault",
      hands: { left: mark(0.17, 1.5, 0, 0.6096), right: mark(-0.17, 1.5, 0, 0.6096) },
      feet: { left: mark(0.13, 2.9), right: mark(-0.13, 2.9) },
      kick: { seconds: 0.32, posture: posture(28, 0, 0, 130) },
      handsDown: { seconds: 0.36, posture: posture(140, 0, 0, 160) },
      inverted: { seconds: 0.15, posture: posture(180, 0, 0, 180) },
      release: { seconds: 0.16, posture: posture(220, 0, 0, 155) },
      feetDown: { seconds: 0.52, posture: posture(20, 0, 0) },
      relax: { seconds: 0.45, posture: straight },
    },
    end: 1.96,
    decisive: "feetDown",
    palms: { rightHand: [0.68, 0.99], leftHand: [0.68, 0.99] },
    takeoff: { rightFoot: 0.32, leftFoot: 0.32 },
    landing: { leftFoot: 1.51, rightFoot: 1.51 },
    flights: [[0.32, 0.68], [0.99, 1.51]],
  },
};

/** The part's contact windows in film seconds, by start. */
function windows(reader: IAutoMoviePerformanceReader, part: string): [number, number][] {
  return reader.contacts
    .filter((contact) => contact.part === part)
    .map(({ start, end }): [number, number] => [start, end])
    .sort((a, b) => a[0] - b[0]);
}

describe("AutoMovieMotionHumanGymnastics tumble", () => {
  for (const [kind, course] of Object.entries(courses))
    test(`a ${kind} bears the palms and soles in its cue order and flies only where authored`, () => {
      const play = AutoMovieMotionHumanGymnastics.tumble({ ...course.params, blend: 0.2 });
      assert.equal(play.law.policy?.decisive, course.decisive);
      const prepared = motionSession().motion.author.prepare({
        type: "performance",
        id: `tumble-${kind}`,
        location,
        performers: [humanPerformer(location, "a", [play])],
      });
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const reader = prepared.value;
      assert.ok(nclose(reader.interval.end, course.end), `ends at ${reader.interval.end} s`);
      for (const [part, [start, end]] of Object.entries(course.palms)) {
        const palm = windows(reader, part);
        assert.equal(palm.length, 1, part);
        assert.ok(nclose(palm[0]![0], start) && nclose(palm[0]![1], end), `${part} ${palm[0]}`);
      }
      for (const part of ["leftFoot", "rightFoot"] as const) {
        const sole = windows(reader, part);
        const takeoff = sole[0]!;
        const landing = sole[sole.length - 1]!;
        assert.ok(nclose(takeoff[0], 0) && nclose(takeoff[1], course.takeoff[part]), `${part} takeoff ${takeoff}`);
        assert.ok(nclose(landing[0], course.landing[part]) && nclose(landing[1], reader.interval.end), `${part} landing ${landing}`);
      }
      for (const [start, end] of course.flights) {
        const mid: number = (start + end) / 2;
        assert.ok(
          reader.contacts.every(({ start: from, end: to }) => !(from < mid && mid < to)),
          `airborne from ${start} to ${end} s`,
        );
      }
    });

  test("refuses a zero-length beat through the compiler", () => {
    const play = AutoMovieMotionHumanGymnastics.tumble({
      ...courses.cartwheel.params,
      kick: { ...floor.kick, seconds: 0 },
      blend: 0.2,
    });
    const prepared = motionSession().motion.author.prepare({
      type: "performance",
      id: "tumble-zero-beat",
      location,
      performers: [humanPerformer(location, "a", [play])],
    });
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.length > 0);
  });
});
