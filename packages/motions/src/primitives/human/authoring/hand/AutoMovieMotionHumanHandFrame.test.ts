import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanHandFrame } from "./AutoMovieMotionHumanHandFrame";

/** prepareAt projects the displayed right palm through the performer's bones. */
test("handFrame prepareAt reads the right palm frame from the displayed performer", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture = motionActionContext(body, {}).entry.posture;
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  let requests = 0;
  const performer = {
    body,
    prepareBones: (requested?: readonly AutoMovieHumanoidBone[]) => {
      ++requests;
      const demand = requested === undefined ? undefined : body.poseResolution.prepareBones(requested);
      return (): IAutoMovieResolvedBones =>
        demand === undefined
          ? body.poseResolution.resolveMap(display(posture))
          : demand.map(display(posture));
    },
  };
  const performance = {
    preparePerformer: (subject: string) => {
      assert.equal(subject, "actor");
      return performer;
    },
  } as unknown as Pick<IAutoMovieMotionHumanPerformance.IView, "preparePerformer">;
  const at = AutoMovieMotionHumanHandFrame.prepareAt(performance, "actor", "right", "palm", "relaxed");
  assert.equal(requests, 1, "the hand surface is bound once");
  const first = at(0);
  const second = at(0);
  assert.deepEqual(first, second);
  assert.ok(Number.isFinite(first.point.x) && Number.isFinite(first.point.y) && Number.isFinite(first.point.z));
  assert.ok(Math.abs(Math.hypot(first.normal.x, first.normal.y, first.normal.z) - 1) <= 1e-9);
  assert.ok(Math.abs(Math.hypot(first.forward.x, first.forward.y, first.forward.z) - 1) <= 1e-9);
});
