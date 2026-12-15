import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanElbowPath } from "./prepareHumanElbowPath";

test("fits the elbow path while preparing and samples it without asking for the hand again", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const hand: IAutoMovieResolvedBone = body.poseResolution.resolveMap(context.entry.pose)[
    AutoMovieCoreBoneIndex.rightHand
  ]!;
  const request: Omit<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback"> = {
    posture: context.entry.posture,
    point: hand.worldPosition,
    rotation: hand.worldRotation,
  };
  const arm = { body, side: "right", fallback: "hang" } as const;
  let requests: number = 0;
  const elbow = prepareHumanElbowPath(2, [1], arm, () => {
    ++requests;
    return request;
  });
  const prepared: number = requests;
  assert.ok(prepared > 0);
  // The hand holds still, so the fitted path is the one elbow the solve places.
  const held: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareSolve(arm)(request).value;
  const times: readonly number[] = [1, 0, 2, 0.5, 1.5, 1, 0, 2];
  const read: readonly IAutoMovieVector3[] = times.map((t: number): IAutoMovieVector3 => elbow(t));
  for (const point of read) assert.ok(AutoMovieCoreVector3.distance(point, held) <= 0.002);
  for (const [again, first] of [[5, 0], [6, 1], [7, 2]] as const)
    assert.ok(AutoMovieCoreVector3.distance(read[again]!, read[first]!) < 1e-12);
  // Sampling, shuffled and repeated, asks for no hand request and solves nothing.
  assert.equal(requests, prepared);
});
