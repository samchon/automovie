import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionClock } from "../phase-clock/motionClock";
import { readAuthoredHumanPhases } from "../phase-clock/readAuthoredHumanPhases";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { preparePoseAdd as poseAdd } from "../motion-compiler/composition/preparePoseAdd";

test("adds a share of the joint's own range and refuses a share of an axis it lacks", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases = readAuthoredHumanPhases(motionClock(1, []), {
    aliases: [],
    silent: [],
    uses: [],
  });
  const part = requireMotionValue(
    poseAdd(context, {
      phases,
      start: "start",
      end: "end",
      rise: 0.2,
      fall: 0.2,
      angles: {
        head: [{ type: "jointRange", share: 0.5, toward: "maximum" }, 4, 0],
      },
    }),
  );
  const joints: readonly IAutoMovieMotionHumanPreparedTrack[] = part.tracks.filter(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean => track.type === "joint",
  );
  assert.equal(joints.length, 1);
  const head: IAutoMovieMotionHumanPreparedJoint = joints[0] as IAutoMovieMotionHumanPreparedJoint;
  assert.equal(head.bone, "head");
  assert.equal(head.blend, "add");
  const maximum: number = (
    body.bones[AutoMovieCoreBoneIndex.head]?.constraint ??
    AutoMovieCoreDefaultHumanoidRom.head
  )!.flexion!.max;
  const added = prepareReadPreparedVector(head.angles)(0.5);
  assert.ok(Math.abs(added.x - maximum / 2) < 1e-9);
  assert.ok(Math.abs(added.y - 4) < 1e-9);

  const refused: ReturnType<typeof readMotionFinding> = readMotionFinding(
    poseAdd(context, {
      phases,
      start: "start",
      end: "end",
      rise: 0.2,
      fall: 0.2,
      angles: { leftLowerLeg: [0, { type: "jointRange", share: 1 }, 0] },
    }),
  );
  assert.equal(refused.kind, "parameter");
  assert.equal(refused.axis, "angles.leftLowerLeg.abduction");
});
