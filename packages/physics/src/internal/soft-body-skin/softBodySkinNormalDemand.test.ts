import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
} from "@automovie/interface";

import { prepareProjectSoftBodySkin } from "./prepareProjectSoftBodySkin";
import { prepareSoftBodySkinTargets } from "./prepareSoftBodySkinTargets";

const HIPS_BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.HIPS_BONE_INDEX;

describe("soft body skin normal demand", () => {
  it("keeps all target positions without reading face slots when no stop can act", () => {
    const skin: IAutoMovieSoftSkin = gridSkin();
    skin.particles[0]!.backStop = null;
    skin.particles[1]!.backStop = { distance: 2, radius: 1 };
    skin.particles[2]!.maxDistance = 0;
    skin.particles[2]!.backStop = { distance: 0, radius: 1 };

    const observed = observedSlots(skin);
    const projection = prepareProjectSoftBodySkin(skin);
    assert.deepEqual(projection.normalSlots, []);
    const read = prepareSoftBodySkinTargets(
      3,
      3,
      skin,
      observed.slot,
      projection.normalSlots,
    )(xyOffsets(skin));

    for (const x of [10, -3, 10]) {
      const sample = read(translatedBones(x));
      const target = skin.particles.flatMap(({ particle }) => [
        x + particle % 3,
        Math.floor(particle / 3),
        0,
      ]);
      assert.deepEqual(Array.from(sample.target), target);
      assert.equal(sample.normal, undefined);
    }
    assert.equal(observed.reads(), 0);
  });

  it("uses only the six incident faces of an interior back stop", () => {
    const skin: IAutoMovieSoftSkin = gridSkin();
    skin.particles[4]!.backStop = { distance: 0, radius: 1 };
    const observed = observedSlots(skin);
    const projection = prepareProjectSoftBodySkin(skin);
    assert.deepEqual(projection.normalSlots, [4]);
    const read = prepareSoftBodySkinTargets(
      3,
      3,
      skin,
      observed.slot,
      projection.normalSlots,
    )(xyOffsets(skin));
    const sample = read(translatedBones(0));
    const expected = new Float64Array(27);
    expected[14] = 1;
    assert.deepEqual(sample.normal, expected);
    // Six incident triangles around the centre, each looking up three slots.
    assert.equal(observed.reads(), 18);
    assert.deepEqual(read(translatedBones(2)).normal, expected);
    assert.equal(observed.reads(), 18);
  });

  it("keeps all normals in skin order when every particle needs a stop", () => {
    const skin: IAutoMovieSoftSkin = gridSkin();
    for (const entry of skin.particles)
      entry.backStop = { distance: 0, radius: 1 };
    const observed = observedSlots(skin);
    const projection = prepareProjectSoftBodySkin(skin);
    const sample = prepareSoftBodySkinTargets(
      3,
      3,
      skin,
      observed.slot,
      projection.normalSlots,
    )(xyOffsets(skin))(translatedBones(0));
    assert.deepEqual(
      Array.from(sample.normal!),
      skin.particles.flatMap(() => [0, 0, 1]),
    );
    // Four cells, two faces per cell, and three slot reads at each incidence.
    assert.equal(observed.reads(), 8 * 3 * 3);
  });

  it("places a free particle's stop from a complete face and drops it when the face collapses", () => {
    const skin: IAutoMovieSoftSkin = {
      actor: "wearer",
      particles: [particle(0), particle(1), particle(4)],
    };
    skin.particles[0]!.backStop = { distance: 0, radius: 1 };
    const prepared = prepareProjectSoftBodySkin(skin);
    const target = prepareSoftBodySkinTargets(
      3,
      3,
      skin,
      observedSlots(skin).slot,
      prepared.normalSlots,
    );
    const bones: IAutoMovieResolvedBones = translatedBones(0);
    const flat = target(xyOffsets(skin))(bones);
    const collapsed = target([0, 0, 0, 1, 0, 0, 2, 0, 0])(bones);
    assert.deepEqual(Array.from(flat.normal!), [0, 0, 1, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual(collapsed.normal, new Float64Array(9));

    const projection = prepared.open();
    const inverseMass = new Float64Array(9);
    const predicted = new Float64Array(27);
    // The centre is one metre behind particle zero along the face normal.
    predicted[2] = -1;
    projection.placeBackStops(inverseMass, flat.target, flat.normal!);
    projection.project(predicted, inverseMass, flat.target);
    assert.equal(predicted[2], -1);

    inverseMass[0] = 1;
    projection.placeBackStops(inverseMass, flat.target, flat.normal!);
    projection.project(predicted, inverseMass, flat.target);
    assert.deepEqual(Array.from(predicted.slice(0, 3)), [0, 0, 0]);

    predicted[2] = -1;
    projection.placeBackStops(inverseMass, collapsed.target, collapsed.normal!);
    projection.project(predicted, inverseMass, collapsed.target);
    assert.equal(predicted[2], -1);
  });
});

function particle(index: number): IAutoMovieSoftSkin.IParticle {
  return { particle: index, weights: [{ bone: "hips", weight: 1 }], maxDistance: 2 };
}

function gridSkin(): IAutoMovieSoftSkin {
  return {
    actor: "wearer",
    particles: Array.from({ length: 9 }, (_, index) => particle(8 - index)),
  };
}

function xyOffsets(skin: IAutoMovieSoftSkin): number[] {
  return skin.particles.flatMap(({ particle }) => [particle % 3, Math.floor(particle / 3), 0]);
}

function translatedBones(x: number): IAutoMovieResolvedBones {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[HIPS_BONE_INDEX] = {
    bone: "hips",
    localRotation: rotation,
    worldPosition: { x, y: 0, z: 0 },
    worldRotation: rotation,
  };
  return bones;
}

function observedSlots(skin: IAutoMovieSoftSkin): {
  slot: Int32Array<ArrayBuffer>;
  reads(): number;
} {
  const slots = new Int32Array(9).fill(-1);
  for (const [index, { particle }] of skin.particles.entries())
    slots[particle] = index;
  let reads: number = 0;
  return {
    slot: new Proxy(slots, {
      get(target, property) {
        if (typeof property === "string" && /^[0-8]$/.test(property)) ++reads;
        return Reflect.get(target, property, target);
      },
    }),
    reads: () => reads,
  };
}
