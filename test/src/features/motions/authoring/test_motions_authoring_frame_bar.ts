import { AutoMovieArchetypeClimbingRope } from "@automovie/archetypes";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
  AutoMovieMotionHumanObject as MotionObject,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { vclose } from "../../internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Read a climbing rope by height at its displayed translation.
 *
 * Scenarios:
 * 1. A 4 m vertical bar centred 4 m above the prop's floor carries a grip
 *    at its midpoint and at both ends. The grip faces the entry across it.
 * 2. A level bar admits its own height. The adjacent out-of-span height and a
 *    non-bar target return typed failures.
 *
 */
export async function test_motions_authoring_frame_bar(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const stock = AutoMovieArchetypeClimbingRope.create({ anchor: 6, length: 4 });
  const rotation = AutoMovieEngineQuaternion.identity();
  const prop: IAutoMovieMotionHumanProp = MotionObject.prop(
    "rope",
    stock,
    { position: { x: 0, y: 0, z: 0 }, rotation },
    (film) => ({ position: { x: 0, y: film, z: 2 }, rotation }),
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
      offset: 1,
    },
  );
  const target: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: "rope",
    site: "line",
  };
  const time: number = 0.5;
  const middle = AutoMovieMotionHumanRefusal.unwrap(
    Frame.bar(context, { target, time }),
  ).frame;
  TestValidator.predicate(
    "bar midpoint follows film seconds",
    vclose(middle.position, { x: 0, y: 5.5, z: 2 }),
  );
  TestValidator.predicate("rope's length and facing are square", vclose(axis(middle, FORWARD), UP) &&
    vclose(axis(middle, UP), { x: 0, y: 0, z: -1 }));
  for (const height of [3.5, 7.5]) {
    const grip = AutoMovieMotionHumanRefusal.unwrap(
      Frame.bar(context, { target, time, height }),
    );
    TestValidator.predicate(
      `bar end at ${height} m`,
      vclose(grip.frame.position, { x: 0, y: height, z: 2 }),
    );
  }
  failure(
    "past the bar end",
    Frame.bar(context, { target, time, height: 7.51 }),
    "reach",
    "height",
  );
  failure(
    "unknown bar site",
    Frame.bar(context, { target: { ...target, site: "missing" }, time }),
    "affordance",
    "target",
  );

  const horizontal: IAutoMovieMotionHumanProp = MotionObject.prop(
    "rope",
    stock,
    {
      position: { x: 0, y: 2, z: 2 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
        90,
      ),
    },
  );
  const level: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [horizontal] },
  );
  const grip = AutoMovieMotionHumanRefusal.unwrap(
    Frame.bar(level, { target, time: 0, height: 2 }),
  );
  TestValidator.predicate(
    "level bar selects its midpoint",
    vclose(grip.frame.position, { x: -4, y: 2, z: 2 }),
  );
  failure(
    "above the level bar",
    Frame.bar(level, { target, time: 0, height: 2.01 }),
    "reach",
    "height",
  );
}

/** Read a frame axis in the world for a direction assertion. */
function axis(frame: IAutoMovieRigidTransform, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, local);
}

/** Assert the reported reason class and blamed input. */
function failure(
  label: string,
  result: IAutoMovieMotionHumanFrame.IPlaceResult,
  kind: "participant" | "affordance" | "reach",
  name: string,
): void {
  TestValidator.predicate(
    label,
    !result.success && result.kind === kind && result.axis === name,
  );
}
