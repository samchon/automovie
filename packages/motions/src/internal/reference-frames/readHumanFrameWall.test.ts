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

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
  assert(found.success);
  close(found.frame.position, { x: toe.worldPosition.x - 0.2, y: 0.9, z: 1.85 });
  close(AutoMovieEngineQuaternion.rotateVector(found.frame.rotation, up), {
    x: 0,
    y: 0,
    z: -1,
  });
  close(AutoMovieEngineQuaternion.rotateVector(found.frame.rotation, forward), up);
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
    assert.equal(refusal.kind, kind);
    assert.equal(refusal.axis, axis);
  }
});
