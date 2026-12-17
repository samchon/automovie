import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";
import { prepareHumanMountRiderGrip } from "../mount-transfers/prepareHumanMountRiderGrip";
import type { IHumanRideHandsHandle } from "./IHumanRideHandsHandle";
import type { IHumanRideHandsMaterialGrip } from "./IHumanRideHandsMaterialGrip";
import { measureRidePalmDepthHandles } from "./measureRidePalmDepthHandles";

test("the full grip rests against the palm even where its centre ray misses a deeper ridge", async () => {
  const scull = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.create());
  const shapes = scull.shapes();
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieCoreQuaternion.identity(),
  };
  const prop = { subject: scull.id, frame: origin, points: {}, shapes, affordances: scull.affordances };
  const body = await humanFixtureBody("m-tall");
  const posture = prepareStandPosture(body)(origin.position, 180);
  for (const side of ["left", "right"] as const) {
    const left = side === "left";
    const site = scull.affordance(left ? "strokeLeftHandle" : "strokeRightHandle");
    const bar = shapes.find((shape) => shape.id === (left ? "strokeLeft-grip" : "strokeRight-grip"))!;
    const hand = body.profile.segments.find((segment) => segment.bone === (left ? "leftHand" : "rightHand"))!;
    const rest = {
      point: site.frame.translation,
      normal: AutoMovieCoreQuaternion.rotateVector(site.frame.rotation, { x: 0, y: 1, z: 0 }),
    };
    const handle: IHumanRideHandsHandle = { side, id: site.id, rest, affordance: site };
    const handles = { [side]: handle };
    const depth = measureRidePalmDepthHandles(body, handles, [side], true, prop)[side];
    assert.ok(depth !== undefined);
    const place = prepareHumanMountRiderGrip(body, side);
    const grip: IHumanRideHandsMaterialGrip = {
      ...rest,
      axis: AutoMovieCoreQuaternion.rotateVector(site.frame.rotation, { x: 1, y: 0, z: 0 }),
      across: left ? -1 : 1,
      radius: site.aperture! / 2,
      palmDepth: depth,
    };
    const wrist = place(posture, grip);
    const pose = { position: wrist.point, rotation: wrist.rotation! };
    const gap = Math.min(...hand.shapes.map((shape) =>
      AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, bar)(pose, origin)));
    assert.ok(Math.abs(gap) <= AutoMovieCoreFilmTolerance.REFINEMENT, `${side} palm clearance ${gap} m`);
    const fallback = measureRidePalmDepthHandles(body, handles, [side], true)[side];
    assert.deepEqual(measureRidePalmDepthHandles(body, handles, [side], true, { ...prop, shapes: [] }), { [side]: fallback });
    assert.deepEqual(measureRidePalmDepthHandles(body, handles, [side], false, prop), {});
    handle.palmDepth = depth;
    assert.deepEqual(measureRidePalmDepthHandles(body, handles, [side], true, prop), {});
  }
});
