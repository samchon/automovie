import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieCoreQuaternion, AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { resolveCustodyKeyPose } from "./resolveCustodyKeyPose";

describe("resolveCustodyKeyPose", () => {
  let context: IAutoMovieMotionHumanActionContext;
  let box: IAutoMovieMotionHumanProp;
  const table: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.75, z: -2 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  };
  const spot: IAutoMovieRigidTransform = {
    position: { x: 1.2, y: 0.8, z: -2.5 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(40),
  };
  beforeAll(async () => {
    box = AutoMovieMotionHumanObject.prop(
      "box",
      requireArchetypeFixture(AutoMovieArchetypeBox.create({
        width: 0.43,
        height: 0.33,
        depth: 0.36,
        sideHandles: true,
      })),
      { type: "floor", at: { x: 0, y: 1, z: 0.45 }, yaw: 30 },
    );
    context = motionActionContext(await humanFixtureBody("m-average"), {}, { props: [box] });
  });

  test("keeps a stated pose", () => {
    const resolved = resolveCustodyKeyPose(
      context,
      { type: "world", transform: table },
      "box",
      spot,
    );
    assert.ok(resolved.success);
    assert.equal(resolved.value, spot);
  });

  test("puts the prop at a place stated from another frame, in its entered attitude", () => {
    const resolved = resolveCustodyKeyPose(
      context,
      { type: "world", transform: table },
      "box",
      { type: "world", transform: spot },
    );
    assert.ok(resolved.success, JSON.stringify(resolved));
    // Composed back by the path's frame, the key stands at the place.
    const world = AutoMovieCoreRigidTransform.prepareCompose(table)(resolved.value);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(world.position[axis] - spot.position[axis]) < 1e-12, axis);
    assert.ok(AutoMovieCoreQuaternion.angle(world.rotation, box.frame.rotation) < 1e-9);
  });
});
