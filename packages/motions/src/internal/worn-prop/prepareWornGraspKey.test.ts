import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkRegion } from "../trunk-pose/prepareHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { prepareWornGraspKey } from "./prepareWornGraspKey";

const ROTATION = { x: 0, y: 0, z: 0, w: 1 };
const WORLD: IAutoMovieRigidTransform = {
  position: { x: 0.3, y: 1.2, z: 0.35 },
  rotation: ROTATION,
};
const WRIST: IAutoMovieMotionHumanHand.IWrist = {
  point: { x: 0.2, y: 1.25, z: 0.33 },
  rotation: ROTATION,
};
const WEAR: IAutoMovieAffordance = {
  id: "wear",
  kind: "socket",
  extent: null,
  frame: {
    translation: { x: 0.01, y: 0.02, z: -0.01 },
    rotation: ROTATION,
    scale: { x: 1, y: 1, z: 1 },
  },
};

test("places the held object's wear socket on the body region", async () => {
  const props = await fixture(true);
  const key = prepareWornGraspKey(props)(WRIST);
  const originalSocket = AutoMovieEngineVector3.add(
    WORLD.position,
    WEAR.frame.translation,
  );
  const wristSocket = AutoMovieEngineVector3.subtract(
    originalSocket,
    WRIST.point,
  );
  const wornSocket = AutoMovieEngineVector3.add(
    key.wrist.point,
    AutoMovieEngineQuaternion.rotateVector(key.wrist.rotation, wristSocket),
  );
  assert.ok(AutoMovieEngineVector3.distance(wornSocket, props.site) < 1e-10);
});

test("refuses a held prop that does not declare a wear socket", async () => {
  const props = await fixture(false);
  assert.throws(
    () => prepareWornGraspKey(props),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "prop" &&
      error.value === "badge",
  );
});

async function fixture(
  withSocket: boolean,
): Promise<Parameters<typeof prepareWornGraspKey>[0]> {
  const body = await humanFixtureBody("m-average");
  const badge: IAutoMovieMotionHumanProp = {
    subject: "badge",
    frame: WORLD,
    points: {},
    affordances: withSocket ? [WEAR] : [],
  };
  const context = motionActionContext(body, {}, { props: [badge] });
  const region = "chestLeft";
  const site = prepareHumanTrunkRegion({ body, region })(
    context.entry.posture,
  ).point;
  return {
    context,
    held: context.prop(badge.subject),
    world: WORLD,
    tip: WEAR,
    at: region,
    site,
    side: "right",
  };
}
