import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanMat } from "../../index";
import { evaluatorPrepareRead } from "../evaluator/evaluatorPrepareRead";
import type { ISupportInterval } from "../locomotion/ISupportInterval";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IKey } from "./IKey";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import { prepareSupportInterval } from "./prepareSupportInterval";

describe("prepareSupportInterval precompiled root curves and holds", () => {
  test("a high pin follows the root while floor probes omit unrelated joints", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
      { x: 0, y: 0, z: 0 },
      0,
    );
    const contacts: readonly ISupportContactPlaced[] = [
      { part: "seat", kind: "bear", identity: 0, placed: 0, limb: 4 },
    ];
    function key(time: number, rise: number): IKey {
      return {
        contacts,
        time,
        posture: {
          ...standing,
          root: { ...standing.root, x: time, y: standing.root.y + rise },
        },
      };
    }
    const keys: readonly IKey[] = [key(0, 0), key(1, 0), key(2, 2), key(3, 2)];
    let reduced: number = 0;
    let complete: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      poseResolution: {
        ...body.poseResolution,
        prepareBones: (
          requested: readonly AutoMovieHumanoidBone[],
        ): IAutoMovieSkeletonPoseResolution.IBoneDemand => {
          const reader: IAutoMovieSkeletonPoseResolution.IBoneDemand =
            body.poseResolution.prepareBones(requested);
          return {
            ...reader,
            map(pose: IAutoMoviePose): IAutoMovieResolvedBones {
              if (pose.root?.translation.y === 0 && requested.includes("hips")) {
                if (body.colliders.bones.every((bone) => requested.includes(bone)))
                  ++complete;
                else if (requested.includes("leftFoot")) {
                  ++reduced;
                  assert.ok(!pose.joints.some(({ bone }) => bone === "head"));
                }
              }
              return reader.map(pose);
            },
          };
        },
      },
    };
    const prepare: ReturnType<typeof prepareSupportInterval> =
      prepareSupportInterval(
        counted,
        undefined,
        undefined,
        undefined,
        undefined,
        keys,
      );
    const grounded: ISupportInterval = requireMotionValue(
      prepare(keys[0]!, keys[1]!, () => null),
    );
    assert.ok(reduced > 0);
    assert.equal(complete, 0);
    // With no low segments the same pin needs the entire floor again.
    const elevated: ISupportInterval = requireMotionValue(
      prepare(keys[2]!, keys[3]!, () => null),
    );
    assert.ok(complete > 0);
    const reads: number = reduced + complete;
    for (const w of [0.75, 0.25, 0.5, 0.25]) {
      assert.ok(Math.abs(grounded.write(w, w).root.x - w) < 1e-12);
      assert.ok(Math.abs(elevated.write(w, 2 + w).root.x - (2 + w)) < 1e-12);
    }
    assert.equal(reduced + complete, reads);
  });

  test("stationary holds and repeated intervals are continuous, order-independent, and deterministic", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, { hold: 2 });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanMat.plank(context),
    );
    const read = evaluatorPrepareRead(body, plan);

    const tPlank: number = plan.events.find((e) => e.name === "plank")!.time;
    const tHeld: number = plan.events.find((e) => e.name === "held")!.time;

    // Stationary hold: posture at start, middle, and end of hold is identical.
    const startHold: IAutoMovieMotionHumanPosture = read(tPlank, [], undefined, context.entry.posture);
    const midHold: IAutoMovieMotionHumanPosture = read(0.5 * (tPlank + tHeld), [], undefined, context.entry.posture);
    const endHold: IAutoMovieMotionHumanPosture = read(tHeld, [], undefined, context.entry.posture);
    assert.ok(
      AutoMovieCoreVector3.distance(startHold.root, midHold.root) <= AutoMovieCoreFilmTolerance.REFINEMENT,
      "plank hold root must remain stationary at midpoint",
    );
    assert.ok(
      AutoMovieCoreVector3.distance(startHold.root, endHold.root) <= AutoMovieCoreFilmTolerance.REFINEMENT,
      "plank hold root must remain stationary at end",
    );

    // Sample at 24 Hz forward, then reverse, then verify continuity and exact repeatability.
    const count: number = Math.ceil(plan.end * 24);
    const times: number[] = Array.from({ length: count + 1 }, (_, i) =>
      Math.min(plan.end, i / 24),
    );
    const forward: IAutoMovieMotionHumanPosture[] = times.map((t) =>
      structuredClone(read(t, [], undefined, context.entry.posture)),
    );
    for (let i: number = 1; i < forward.length; ++i) {
      const step: number = AutoMovieCoreVector3.distance(forward[i - 1]!.root, forward[i]!.root);
      assert.ok(step < 0.25, `root jumped ${step} m between frames ${i - 1} and ${i}`);
    }
    for (let i: number = times.length - 1; i >= 0; --i) {
      const rev: IAutoMovieMotionHumanPosture = read(times[i]!, [], undefined, context.entry.posture);
      assert.deepEqual(rev.root, forward[i]!.root, `reverse read root mismatch at frame ${i}`);
      assert.equal(rev.pitch, forward[i]!.pitch, `reverse read pitch mismatch at frame ${i}`);
      assert.equal(rev.roll, forward[i]!.roll, `reverse read roll mismatch at frame ${i}`);
      assert.equal(rev.yaw, forward[i]!.yaw, `reverse read yaw mismatch at frame ${i}`);
    }
  });
});
