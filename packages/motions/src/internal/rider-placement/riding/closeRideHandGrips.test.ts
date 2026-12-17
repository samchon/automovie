import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreHumanoidSurfaceRays,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieMotionHumanPropReader, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanGripFrames } from "../../body-kinematics/prepareHumanGripFrames";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { prepareHumanMountRiderGrip } from "../mount-transfers/prepareHumanMountRiderGrip";
import type { IHumanRideHandsMaterialGrip } from "./IHumanRideHandsMaterialGrip";
import { closeRideHandGrips } from "./closeRideHandGrips";
import { measureRidePalmDepth } from "./measureRidePalmDepth";

test("a hand closes on the scull handle without curling through its shaft", async () => {
  const model = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.create());
  const handle = model.affordance("strokeRightHandle");
  const shapes = model.shapes();
  const shaft = shapes.find((shape) => shape.id === "strokeRight-shaft")!;
  const handleShape = shapes.find((shape) => shape.id === "strokeRight-grip")!;
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity(),
  };
  const support: IAutoMovieMotionHumanPropReader = {
    prop: { subject: model.id, frame: origin, points: {}, shapes, affordances: model.affordances },
    frame: () => origin,
    state: () => ({}),
  };
  const body = await humanFixtureBody("m-tall");
  const posture = prepareStandPosture(body)(origin.position, 180);
  const grip: IHumanRideHandsMaterialGrip = {
    point: handle.frame.translation,
    axis: AutoMovieCoreQuaternion.rotateVector(handle.frame.rotation, { x: 1, y: 0, z: 0 }),
    normal: AutoMovieCoreQuaternion.rotateVector(handle.frame.rotation, { x: 0, y: 1, z: 0 }),
    radius: handle.aperture! / 2,
    across: 1,
    palmDepth: measureRidePalmDepth(body, "right", AutoMovieCoreHumanoidSurfaceRays.prepareTools(body.skeleton, body.profile)),
  };
  const closed = closeRideHandGrips(body, model.id, support, posture, { right: grip },
    { right: handle.id }, { right: handle }, origin, 0);
  assert.ok(closed.success);
  // A different oar can pass through this location in the rest drawing.
  // Its independent articulation cannot be frozen into the closing hand.
  assert.ok(handleShape.kind === "capsule");
  const other = { ...handleShape, id: "strokeLeft-grip", radius: handleShape.radius * 2 };
  const adjacent = closeRideHandGrips(body, model.id, {
    ...support,
    prop: { ...support.prop, shapes: [other, ...shapes.filter((shape) => shape.id !== other.id)] },
  }, posture, { right: grip }, { right: handle.id }, { right: handle }, origin, 0);
  const wrist = prepareHumanMountRiderGrip(body, "right")(posture, grip);
  const fingers = prepareHumanGripFrames(body, [
    "rightHand", "rightLittleProximal", "rightLittleIntermediate", "rightLittleDistal",
    "rightMiddleProximal", "rightMiddleIntermediate", "rightMiddleDistal",
  ]);
  const placed = fingers.frames(closed.value.right!);
  const rest = placed[AutoMovieCoreBoneIndex.rightHand]!;
  // Express the actual oar in the same coordinates as the closed finger capsules.
  const rotation = AutoMovieCoreQuaternion.multiply(rest.worldRotation, AutoMovieCoreQuaternion.inverse(wrist.rotation!));
  const oar = {
    position: AutoMovieCoreVector3.subtract(rest.worldPosition, AutoMovieCoreQuaternion.rotateVector(rotation, wrist.point)),
    rotation,
  };
  function gap(part: typeof shaft): number {
    return Math.min(...fingers.capsules(placed).map(({ shape, frame }) =>
      AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, part)(frame, oar)));
  }
  const clearance = gap(shaft);
  assert.ok(clearance >= -AutoMovieCoreFilmTolerance.RIGID, `shaft clearance ${clearance} m`);
  assert.ok(Math.abs(gap(handleShape)) <= AutoMovieCoreFilmTolerance.REFINEMENT);
  assert.deepEqual(adjacent, closed);
});
