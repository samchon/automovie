import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { readHumanFrameWall } from "./readHumanFrameWall";

const up = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: 1 };
const request: IAutoMovieMotionHumanFrame.IWallProps = {
  wall: "wall",
  side: "left",
  time: 0,
  height: 0.5,
  along: 0.2,
};
const body = humanFixtureBody("m-average");

function close(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  assert(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-10);
}

async function context(
  rotation: IAutoMovieQuaternion = { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
): Promise<IAutoMovieMotionHumanActionContext> {
  const face: IAutoMovieAffordance = {
    id: "face",
    kind: "surface",
    extent: null,
    width: 2,
    depth: 0.8,
    frame: {
      translation: { x: 0, y: 0.4, z: 0 },
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const wall = AutoMovieMotionHumanObject.prop(
    "wall",
    { affordances: [face] },
    { at: { x: 0, y: 0.4, z: 1.85 }, yaw: 0, fixed: true },
  );
  return motionActionContext(await body, {}, {
    at: { x: 0, y: 0.4, z: 0 },
    props: [wall],
  });
}

test("keeps the displayed toe's horizontal coordinate and uses the planted floor", async (): Promise<void> => {
  const planted = await context();
  const bones = planted.body.poseResolution.resolveMap(planted.entry.pose);
  const toe = bones[AutoMovieEngineBoneIndex.leftToes];
  assert(toe);
  const found = readHumanFrameWall(planted, request);
  assert(found.success && found.value !== null);
  close(found.value.position, { x: toe.worldPosition.x - 0.2, y: 0.9, z: 1.85 });
  close(AutoMovieEngineQuaternion.rotateVector(found.value.rotation, up), {
    x: 0,
    y: 0,
    z: -1,
  });
  close(AutoMovieEngineQuaternion.rotateVector(found.value.rotation, forward), up);
});

test("rejects points outside either rectangle dimension and horizontal surfaces", async (): Promise<void> => {
  const vertical = await context();
  const horizontal = await context({ x: 0, y: 0, z: 0, w: 1 });
  for (const [input, props, kind, axis] of [
    [vertical, { ...request, height: 0.81 }, "reach", "height"],
    [vertical, { ...request, along: 2 }, "reach", "height"],
    [vertical, { ...request, wall: "missing" }, "participant", "wall"],
    [horizontal, request, "affordance", "wall"],
  ] as const) {
    const refusal = readHumanFrameWall(input, props);
    assert(!refusal.success);
    assert.equal(refusal.errors[0]!.kind, kind);
    assert.equal(refusal.errors[0]!.axis, axis);
  }
});
