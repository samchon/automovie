import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareGloveJoints } from "./prepareGloveJoints";

test("glove insertion angles share fixed fingers and retain their own arm", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  let bindings: number = 0;
  const finger: IAutoMovieMotionHumanPreparedJoint = {
    type: "joint", bone: "rightIndexDistal", start: 0, end: 1, blend: "replace",
    get angles(): IAutoMovieMotionHumanPreparedCurve {
      ++bindings;
      return { degree: 0, width: 3, times: [0], coefficients: [15, 0, 0] };
    },
  };
  const bind: ReturnType<typeof prepareGloveJoints> = prepareGloveJoints(body, entry, [finger]);
  const flat: ReturnType<typeof bind> = bind([]);
  assert.ok(nclose(flat(0).joints.rightIndexDistal![0], 15, 0));
  const readers: ReturnType<typeof bind>[] = [];
  for (let i: number = 0; i < 8; ++i)
    readers.push(bind([{
      type: "joint", bone: "rightHand", start: 0, end: 1, blend: "replace",
      angles: { degree: 0, width: 3, times: [0], coefficients: [i + 1, 0, 0] },
    }]));
  for (const index of [7, 2, 4, 0, 6, 1, 3, 5, 7]) {
    const pose: IAutoMovieMotionHumanPosture = readers[index]!(0.5);
    assert.ok(nclose(pose.joints.rightHand![0], index + 1, 0));
    assert.ok(nclose(pose.joints.rightIndexDistal![0], 15, 0));
  }
  assert.equal(bindings, 1);
});
