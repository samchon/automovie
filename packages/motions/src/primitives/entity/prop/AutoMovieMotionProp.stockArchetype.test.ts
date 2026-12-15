import {
  AutoMovieArchetypeFlower,
  AutoMovieArchetypeGrass,
  AutoMovieArchetypeShrub,
} from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionProp } from "./AutoMovieMotionProp";
import { StockChainFixture } from "../../../internal/test/motions/entity/StockChainFixture";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const { PLACEMENT } = StockChainFixture;

/**
 * Pin that the vegetation pose drives the stock flower's stem on its own hinge.
 *
 * The entity is the archetype's model as the engine lowers it, with no rig of
 * the test's own. The branch is the daisy's stem as its hinge draws it: the
 * length to the bloom and the radius as drawn, along the hinge's +X. A wind
 * along the plant's +Z turns the hinge by the beam law's own tip slope for that
 * stem at its drawn base and direction: the stem's base holds and its tip
 * leans downwind about the hinge's +Y. The material is the law's own test
 * branch's, since no source read gives a daisy stem's.
 */
test("the vegetation pose bends the stock flower's stem on its own hinge", (): void => {
  const flower = requireArchetypeFixture(AutoMovieArchetypeFlower.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(flower);
  const stem = flower.affordance("stem").frame;
  const along = AutoMovieCoreQuaternion.rotateVector(stem.rotation, { x: 1, y: 0, z: 0 });
  const across = AutoMovieCoreVector3.cross(
    AutoMovieCoreQuaternion.rotateVector(stem.rotation, { x: 0, y: 1, z: 0 }),
    along,
  );
  const bloom: number = flower.dimensions.bloom ?? Number.NaN;
  const height: number = flower.dimensions.height ?? Number.NaN;
  const drawn = flower.parts.find(({ id }) => id === "stem")!.geometry;
  const radius: number =
    drawn.type === "primitive" && drawn.shape.type === "cylinder" ? drawn.shape.radius : Number.NaN;
  const branch = {
    length: height - (bloom / 2) * Math.SQRT1_2,
    radius,
    tip: radius,
    stiffness: 1e7,
    density: 600,
    leaves: 0,
    damping: 0.2,
  };
  const wind = { mean: { x: 0, y: 0, z: 3 } };
  const posed = AutoMovieMotionProp.vegetationPose({
    entity,
    link: "stem",
    branch,
    placement: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    wind,
    start: 2,
    end: 6,
  });
  if (!posed.success) assert.fail(posed.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const beam = AutoMovieMotionProp.vegetation({
    branch: { ...branch, base: stem.translation, direction: along },
    wind,
  });
  if (!beam.success) assert.fail(beam.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  assert(posed.value !== null && beam.value !== null);
  const shown = AutoMovieCoreEntity.prepare(entity);
  for (const t of [2, 4, 6]) {
    const pose = posed.value.pose(t);
    const travel: number = pose.travels.stem ?? Number.NaN;
    assert.ok(Math.abs(travel - beam.value(t).angle(1)) <= 1e-9, `travel at ${t} s: ${travel}`);
    assert.ok(travel > 0, `travel at ${t} s: ${travel}`);
    const turn: number = (travel * Math.PI) / 180;
    const frame = shown.pose(pose).links.stem!;
    const tip = AutoMovieCoreRigidTransform.preparePoint(frame)({ x: branch.length, y: 0, z: 0 });
    for (const axis of ["x", "y", "z"] as const) {
      assert.ok(Math.abs(frame.position[axis] - stem.translation[axis]) <= 1e-9, `base ${axis} at ${t} s`);
      const expected: number =
        stem.translation[axis] + branch.length * (Math.cos(turn) * along[axis] + Math.sin(turn) * across[axis]);
      assert.ok(Math.abs(tip[axis] - expected) <= 1e-9, `tip ${axis} at ${t} s: ${tip[axis]} vs ${expected}`);
    }
    assert.ok(across.z > 0 && tip.z > stem.translation.z + branch.length * along.z, `downwind at ${t} s`);
  }
});

test("stock grass culms and shrub stems bend independently on their material hinges", (): void => {
  const fixtures = [
    {
      model: requireArchetypeFixture(AutoMovieArchetypeGrass.create()),
      prefix: "culm",
      segments: ["culm", "raceme"],
      count: 5,
    },
    {
      model: requireArchetypeFixture(AutoMovieArchetypeShrub.create()),
      prefix: "stem",
      segments: ["stem"],
      count: 3,
    },
  ] as const;
  for (const { model, prefix, segments, count } of fixtures) {
    const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(model);
    const shown = AutoMovieCoreEntity.prepare(entity);
    const initial = shown.pose({ root: PLACEMENT, links: {}, travels: {} }).links;
    function branch(index: number): AutoMovieMotionProp.IVegetationHinge<string> {
      const cylinders = segments.map((part) => {
        const geometry = model.parts.find(({ id }) => id === `${part}-${index}`)?.geometry;
        assert.ok(geometry?.type === "primitive" && geometry.shape.type === "cylinder");
        return geometry.shape;
      });
      return {
        link: `${prefix}${index}`,
        branch: {
          length: cylinders.reduce((length, cylinder) => length + cylinder.height, 0),
          radius: cylinders[0]!.radius,
          tip: cylinders.at(-1)!.radius,
          stiffness: 1e9,
          density: 600,
          leaves: 0,
          damping: 0.2,
        },
      };
    }
    const bindings: Parameters<typeof AutoMovieMotionProp.vegetationSiblingPose>[0]["branches"] = [
      branch(0), branch(1), ...Array.from({ length: count - 2 }, (_, i) => branch(i + 2)),
    ];
    const wind = {
      mean: AutoMovieCoreQuaternion.rotateVector(PLACEMENT.rotation, { x: 0, y: 0, z: 0.75 }),
    };
    const result = AutoMovieMotionProp.vegetationSiblingPose({
      entity, branches: bindings, placement: PLACEMENT, wind, start: 2, end: 6,
    });
    if (!result.success)
      assert.fail(`${model.id}: ${result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n")}`);
    assert(result.value !== null);
    const { pose } = result.value;
    for (const time of [2, 4, 6]) {
      const frame = pose(time);
      const displayed = shown.pose(frame).links;
      assert.equal(Object.keys(frame.travels).length, count);
      for (const binding of bindings) {
        const { link, branch } = binding;
        const rest = initial[link]!;
        const current = displayed[link]!;
        const direction = AutoMovieCoreQuaternion.rotateVector(rest.rotation, { x: 1, y: 0, z: 0 });
        const beam = AutoMovieMotionProp.vegetation({
          branch: { ...branch, base: rest.position, direction }, wind,
        });
        if (!beam.success)
          assert.fail(`${link}: ${beam.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n")}`);
        assert(beam.value !== null);
        assert.ok(AutoMovieCoreVector3.distance(current.position, rest.position) <= 1e-9);
        assert.ok(frame.travels[link]! > 0 && frame.travels[link]! < 90);
        const leaned = AutoMovieCoreQuaternion.rotateVector(current.rotation, { x: 1, y: 0, z: 0 });
        const bend = beam.value(time);
        const free = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.prepareAxisAngle(bend.axis)(bend.angle(1)),
          direction,
        );
        const axis = AutoMovieCoreQuaternion.rotateVector(rest.rotation, { x: 0, y: 1, z: 0 });
        const projected = AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.addScaled(
          free, axis, -AutoMovieCoreVector3.dot(free, axis),
        ));
        assert.ok(AutoMovieCoreVector3.distance(leaned, projected) <= 1e-9);
        assert.ok(AutoMovieCoreVector3.dot(leaned, wind.mean) > AutoMovieCoreVector3.dot(direction, wind.mean));
      }
    }
  }
});
