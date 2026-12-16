import { nclose } from "@automovie/config";
import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWork,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { readHumanBone } from "../body-kinematics/readHumanBone";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { poseKeysResult } from "./poseKeysResult";
import { poseRoot } from "./poseRoot";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("poseKeys", () => {
  let context: IAutoMovieMotionHumanActionContext;
  let phases: IAutoMovieMotionHumanPhases;
  // The lumbar joint's flexion range end, degrees.
  let end: number;
  beforeAll(async () => {
    const body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {});
    phases = requireMotionValue(AutoMovieMotionHumanPhases.of(context, { approach: 0.6, hold: 0.5, release: 0.4 }));
    end = AutoMovieCoreKinematics.getConstraint("spine", readHumanBone(body, "spine")?.constraint ?? null)!
      .flexion!.max;
  });

  /** Keys of the entry posture with the spine flexed by each angle, at the instants. */
  function keys(
    angles: readonly number[],
    at: readonly IAutoMovieMotionHumanPhases.Instant[],
  ): IAutoMovieMotionHumanPose.IKeys {
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    return {
      phases,
      keys: angles.map((degrees: number, i: number): IAutoMovieMotionHumanPose.IKey => ({
        time: at[i]!,
        posture: { ...entry, joints: { ...entry.joints, spine: [degrees, 0, 0] } },
      })),
    };
  }

  test("admits keys inside the range whose path stays between them", () => {
    for (const [angles, at] of [
      // A fast rise onto a slow one.
      [[0, end - 0.5, end - 0.4], ["start", "contact", "end"]],
      // The rise held over its last two keys.
      [[0, end - 0.5, end - 0.5], ["start", "contact", "end"]],
      // One minimum-jerk segment.
      [[0, end - 0.5], ["start", "contact"]],
      // An even rise.
      [[0, (end - 0.5) / 2, end - 0.5], ["start", "contact", "end"]],
    ] as const)
      requireMotionValue(poseKeysResult(context, keys(angles, at)));
  });

  test("refuses unrepresentable selected joint and root motion on an admitted clock", (): void => {
    const long: IAutoMovieMotionHumanPhases = {
      ...phases, end: 1e100, time: (name: IAutoMovieMotionHumanPhases.Instant): number => name === "start" ? 0 : 1e100,
    };
    const joint: ReturnType<typeof poseKeysResult> = poseKeysResult(context, {
      ...keys([0, 8], ["start", "end"]), phases: long, channels: ["trunk"],
    });
    const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const root: ReturnType<typeof poseRoot> = poseRoot(context, {
      phases: long,
      keys: [
        { time: "start", root: { position: { x: 0, y: 0, z: 0 }, rotation } },
        { time: "end", root: { position: { x: 1, y: 0, z: 0 }, rotation } },
      ],
    });
    for (const outcome of [joint, root]) {
      assert.ok(!outcome.success);
      assert.equal(outcome.value, null);
      assert.equal(outcome.errors[0]!.axis, "keys");
    }
  });

  test("selects nonadjacent joints after range admission without fitting unrequested goals", () => {
    const base: IAutoMovieMotionHumanPose.IKeys = keys([0, 8], ["start", "contact"]);
    let fits: number = 0;
    const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(poseKeysResult({
      ...context,
      work: (work: IAutoMovieMotionHumanWork): void => {
        if (work.command === "prepareHumanGoalTracks") ++fits;
      },
    }, {
      ...base,
      channels: ["head"],
      keys: base.keys.map((key: IAutoMovieMotionHumanPose.IKey, i: number): IAutoMovieMotionHumanPose.IKey => ({
        ...key,
        posture: {
          ...key.posture,
          joints: { neck: [4 * i, 0, 0], spine: [8 * i, 0, 0], head: [6 * i, 0, 0] },
          limbs: { leftArm: { point: { x: 0, y: 1, z: 0 }, bend: { x: 0, y: 0, z: -1 } } },
        },
      })),
    }));
    assert.equal(fits, 0);
    assert.equal(part.tracks.length, 2);
    for (const [i, track] of part.tracks.entries()) {
      assert.ok(track.type === "joint");
      assert.equal(track.bone, i === 0 ? "neck" : "head");
      const read: ReturnType<typeof prepareReadPreparedVector> = prepareReadPreparedVector(track.angles);
      const middle: number = (track.start + track.end) / 2;
      assert.ok(nclose(read(middle).x, i === 0 ? 2 : 3, 1e-12));
    }
    const rejected: ReturnType<typeof poseKeysResult> = poseKeysResult(context, {
      ...keys([0, end + 5], ["start", "contact"]),
      channels: ["head"],
    });
    assert.ok(!rejected.success);
    assert.equal(rejected.errors[0]?.axis, "keys[1].posture");
  });

  test("encodes the root in the displayed frame when a whole-body turn moves the key", () => {
    const base: IAutoMovieMotionHumanPose.IKeys = keys([0, 0], ["start", "contact"]);
    for (const turn of [false, true]) {
      const part: IAutoMovieMotionHumanPreparedPart = requireMotionValue(poseKeysResult(context, {
        ...base,
        channels: ["root"],
        keys: base.keys.map((key: IAutoMovieMotionHumanPose.IKey, i: number): IAutoMovieMotionHumanPose.IKey => ({
          ...key,
          posture: {
            ...key.posture,
            limbs: {},
            root: { x: 1 + 2 * i, y: 0, z: 0 },
            ...(turn ? { rotation: {
              about: { x: 1, y: 0, z: 0 },
              turn: { x: 0, y: 1, z: 0, w: 0 },
            } } : {}),
          },
        })),
      }));
      const track = part.tracks[0]!;
      assert.ok(track.type === "root");
      const read: ReturnType<typeof prepareReadPreparedVector> = prepareReadPreparedVector(track.position);
      assert.equal(track.position.minimumJerk, true);
      assert.ok(nclose(read(track.end).x, turn ? -1 : 3, 1e-12));
      assert.ok(nclose(read((track.start + track.end) / 2).x, turn ? 0 : 2, 1e-12));
    }
  });

  test("refuses a key past the range on that key's posture with the range, never clamping it", () => {
    const result: ReturnType<typeof poseKeysResult> =
      poseKeysResult(context, keys([0, end + 5], ["start", "contact"]));
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.kind, "parameter");
    assert.equal(result.errors[0]?.axis, "keys[1].posture");
    assert.ok(result.errors[0]?.feasible?.kind === "range");
    assert.equal(result.errors[0].feasible.maximum, end);
  });

  test("refuses a key that changes the limb goals or states a lying attitude alone", () => {
    const base = keys([0, 10], ["start", "contact"]);
    const second = base.keys[1]!;
    const cases: [IAutoMovieMotionHumanPose.IKey, string][] = [
      [
        {
          ...second,
          posture: {
            ...second.posture,
            limbs: { leftArm: { point: { x: 0, y: 1, z: 0 }, bend: { x: 0, y: 0, z: -1 } } },
          },
        },
        "keys[1].posture.limbs",
      ],
      [{ ...second, lying: { yaw: 0, turn: 0 } }, "keys[1].lying"],
    ];
    for (const [changed, axis] of cases) {
      const result: ReturnType<typeof poseKeysResult> =
        poseKeysResult(context, { ...base, keys: [base.keys[0]!, changed] });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]?.kind, "parameter");
      assert.equal(result.errors[0]?.axis, axis);
    }
  });
});
