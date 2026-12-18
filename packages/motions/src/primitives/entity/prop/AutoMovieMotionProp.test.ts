import { AutoMovieArchetypeFlower } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionProp } from "./AutoMovieMotionProp";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * The stock daisy's stem, driven by a wind on its own hinge: the stem's base
 * holds where it stands and the stem leans downwind.
 */
test("a wind leans the stock flower's stem downwind about its held base", (): void => {
  const flower = requireArchetypeFixture(AutoMovieArchetypeFlower.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(flower);
  const height: number = flower.dimensions.height ?? Number.NaN;
  const placement: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const wind: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionProp.vegetationPose({
      entity,
      link: "stem",
      // The stem's material is the test's own: no source gives a daisy stem's.
      branch: {
        length: height,
        radius: 0.002,
        tip: 0.002,
        stiffness: 1e7,
        density: 600,
        leaves: 0,
        damping: 0.2,
      },
      placement,
      wind: { mean: wind },
      start: 2,
      end: 6,
    }),
  );
  const shown = AutoMovieCoreEntity.prepare(entity);
  const rest = shown.pose({ root: placement, links: {}, travels: {} }).links.stem!;
  const along = (rotation: IAutoMovieRigidTransform["rotation"]): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 });
  for (const time of [2, 4, 6]) {
    const stem = shown.pose(plan.pose(time)).links.stem!;
    assert.ok(
      AutoMovieCoreVector3.distance(stem.position, rest.position) <= 1e-9,
      `the stem's base moves at ${time} s`,
    );
    assert.ok(
      AutoMovieCoreVector3.dot(along(stem.rotation), wind) >
        AutoMovieCoreVector3.dot(along(rest.rotation), wind),
      `the stem does not lean downwind at ${time} s`,
    );
  }
});
