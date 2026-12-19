import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanGymnastics } from "./AutoMovieMotionHumanGymnastics";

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

// A right-leading floor course from quiet standing, facing +Z with the left
// along +X: the palms 0.95 m ahead and the soles 2.2 m ahead.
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
  hands: { left: mark(0.2, 1), right: mark(-0.2, 1) },
  feet: { left: mark(0.2, 2), right: mark(-0.2, 2) },
  kick: { seconds: 0.25, posture: straight },
  handsDown: { seconds: 0.25, posture: straight },
  inverted: { seconds: 0.25, posture: posture(180, 0, 0) },
  feetDown: { seconds: 0.25, posture: straight },
  relax: { seconds: 0.25, posture: straight },
};

// Each cue falls at the sum of the beat seconds up to it.
const courses: Record<IAutoMovieMotionHumanGymnastics.Tumble["kind"], ICourse> = {
  // Never airborne, the cartwheel holds level keys of 0.25 s each but the
  // inverted one: kick 0.25, handsDown 0.5, inverted 0.75, firstHandUp 1,
  // firstFootDown 1.25, feetDown 1.5, relax 1.75.
  cartwheel: {
    params: {
      ...level,
      kind: "cartwheel",
      lead: "right",
      firstHandUp: level.kick,
      firstFootDown: level.kick,
    },
    end: 1.75,
    decisive: "inverted",
    palms: { rightHand: [0.5, 1], leftHand: [0.75, 1.25] },
    takeoff: { rightFoot: 0.5, leftFoot: 0.25 },
    landing: { leftFoot: 1.25, rightFoot: 1.5 },
    flights: [],
  },
  // kick 0.3, handsDown 0.62, inverted 0.92, release 1.08, feetDown 1.6, relax 1.96;
  // the round-off turns about in the flight and lands facing back.
  roundOff: {
    params: {
      ...floor,
      kind: "roundOff",
      lead: "right",
      feet: { left: mark(0.13, 2.2, 180), right: mark(-0.13, 2.2, 180) },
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
  // kick 0.32, handsDown 0.68, inverted 0.83, release 0.99, feetDown 1.51, relax 1.96:
  // both feet leave at the kick for the palms on a 24 in box top 1.5 m ahead,
  // then fly off it onto the floor 2.9 m ahead.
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

/** The part's contact windows in action seconds, by start. */
function windows(plan: IAutoMovieMotionHumanPrepared, part: string): [number, number][] {
  return plan.contacts
    .filter((contact: IAutoMovieMotionHumanPreparedContact): boolean => contact.part === part)
    .map(({ start, end }: IAutoMovieMotionHumanPreparedContact): [number, number] => [start * plan.end, end * plan.end])
    .sort((a: [number, number], b: [number, number]): number => a[0] - b[0]);
}

describe("AutoMovieMotionHumanGymnastics tumble", () => {
  for (const [kind, course] of Object.entries(courses))
    test(`a ${kind} bears the palms and soles in its cue order and flies only where authored`, async () => {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanGymnastics.tumble(motionActionContext(body, course.params)),
      );
      assert.ok(nclose(plan.end, course.end), `ends at ${plan.end} s`);
      assert.equal(plan.decisive, course.decisive);
      for (const [part, [start, end]] of Object.entries(course.palms)) {
        const palm: [number, number][] = windows(plan, part);
        assert.equal(palm.length, 1, part);
        assert.ok(nclose(palm[0]![0], start) && nclose(palm[0]![1], end), `${part} ${palm[0]}`);
      }
      for (const part of ["leftFoot", "rightFoot"] as const) {
        const sole: [number, number][] = windows(plan, part);
        const takeoff: [number, number] = sole[0]!;
        const landing: [number, number] = sole[sole.length - 1]!;
        assert.ok(nclose(takeoff[0], 0) && nclose(takeoff[1], course.takeoff[part]), `${part} takeoff ${takeoff}`);
        assert.ok(nclose(landing[0], course.landing[part]) && nclose(landing[1], plan.end), `${part} landing ${landing}`);
      }
      for (const [start, end] of course.flights) {
        const mid: number = (start + end) / 2;
        assert.ok(
          plan.contacts.every(({ start: from, end: to }: IAutoMovieMotionHumanPreparedContact): boolean =>
            !(from * plan.end < mid && mid < to * plan.end)),
          `airborne from ${start} to ${end} s`,
        );
      }
    });

  test("refuses an upright two-palm key before it reads any beat", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const kick: IAutoMovieMotionHumanGymnastics.IBeat = { ...floor.kick, seconds: 0 };
    const refusal: IAutoMovieMotionError = readMotionFinding(
      AutoMovieMotionHumanGymnastics.tumble(motionActionContext(body, {
        ...courses.cartwheel.params,
        inverted: { ...floor.inverted, posture: straight },
        kick,
      })),
    );
    assert.deepEqual([refusal.kind, refusal.axis], ["parameter", "inverted.posture"]);
    const beat: IAutoMovieMotionError = readMotionFinding(
      AutoMovieMotionHumanGymnastics.tumble(motionActionContext(body, { ...courses.cartwheel.params, kick })),
    );
    assert.deepEqual([beat.kind, beat.axis], ["parameter", "kick.seconds"]);
  });
});
