import { AutoMovieArchetypeStageFootwear } from "@automovie/archetypes";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieHumanBodyAnatomy, AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { m1 } from "../../executable/population/human-parameters/internal/m1";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../index";
import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { UP } from "../reference-frames/UP";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";

/** A clear hand can still pull the sole through the seated person's thigh. */
test("a seated pickup lifts the shoe upright and keeps its sole outside both legs", () => {
  const rig = AutoMovieHumanCanonicalBody.prepare(m1, { id: "m1", mass: 75 });
  const body = AutoMovieMotionHumanBody.create(
    rig.skeleton, rig.profile, rig.anthropometry, AutoMovieHumanBodyAnatomy.sexOf(m1),
  );
  const model = requireArchetypeFixture(AutoMovieArchetypeStageFootwear.create({
    id: "shoe", kind: "shoe", length: 0.34, width: 0.123, height: 0.045,
  }));
  const seat = { at: { x: 0, y: 0.42, z: -0.25 }, yaw: 0, depth: 0.45 };
  for (const hand of ["left", "right"] as const) {
    const at: IAutoMovieVector3 = { x: hand === "left" ? 0.43 : -0.43, y: 0.73, z: 0.12 };
    const shoe = AutoMovieMotionHumanObject.prop("shoe", model, { at, yaw: 0 });
    const film = requireMotionValue(AutoMovieMotionHumanPerformance.prepare({
      seed: "wardrobe-change",
      performers: [{
        subject: "actor", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [shoe],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "everydaySit", template: AutoMovieMotionHumanEveryday.sit,
        params: { seat, hold: 0.8 },
      }).play({
        name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "shoe", hand, handle: "hold", lift: 0.04 },
      }).node,
    }));
    const pickup = film.segments("actor").at(-1)!;
    const lifted = pickup.motion.events.find((event) => event.name === "lifted");
    assert.ok(lifted);
    const start: number = pickup.offset + lifted.time;
    const frame = film.prop("shoe");
    const bones = film.bones("actor");
    const sole = shoe.shapes?.find(({ id }) => id === "sole");
    assert.ok(sole);
    const place = prepareHumanColliderPlacementPlace(
      body.colliders.segments.filter(({ bone }) => /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone)),
      ({ shapes }) => shapes.map((shape) => AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, sole)),
    );
    const steps: number = Math.ceil((film.end - start) * 120);
    let gap: number = Infinity;
    for (let i: number = steps; i >= 0; --i) {
      const time: number = start + (film.end - start) * i / steps;
      const pose = frame(time);
      for (const leg of place(bones(time)))
        for (const distance of leg.prepared)
          gap = Math.min(gap, distance(leg.pose, pose));
    }
    assert.ok(gap >= -AutoMovieCoreFilmTolerance.RIGID, `${hand} sole gap ${gap} m`);
    assert.ok(AutoMovieCoreVector3.distance(
      frame(start).position, { ...at, y: at.y + 0.04 },
    ) <= AutoMovieCoreFilmTolerance.REFINEMENT);
    const up = AutoMovieCoreQuaternion.rotateVector(frame(film.end).rotation, UP);
    assert.ok(AutoMovieCoreVector3.angleBetween(up, UP) * 180 / Math.PI <= AutoMovieCoreRomTolerance);
  }
});
