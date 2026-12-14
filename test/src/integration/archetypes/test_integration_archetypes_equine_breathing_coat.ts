import {
  AutoMovieArchetypeEquineBreathing,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeRide,
} from "@automovie/archetypes";
import type { IAutoMovieModelPart } from "@automovie/interface";
import { AutoMovieRenderSceneLayout, AutoMovieRenderThreeKind, type IAutoMovieRenderModelObject } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";

/**
 * Swell the displayed coat with the breathing ribcage: the outermost coat
 * vertex wholly on the ribcage joint moves out by the breath's girth swing in
 * the rendered skinned mesh, at the full breath of a saddled horse's walk.
 */
export function test_integration_archetypes_equine_breathing_coat(): void {
  const created = AutoMovieArchetypeHorse.create({ tack: "saddle", tempo: 0 }, 29);
  assert.ok(created.success);
  const horse = created.value;
  const ride = AutoMovieArchetypeRide.along(horse, {
    start: { x: 0, z: 0, heading: 0 },
    startSpeed: 0,
    cruise: 1,
    endSpeed: 0,
    acceleration: 1,
    deceleration: 1,
    legs: [{ kind: "straight", length: 4 }],
  });
  assert.ok(ride.success);
  const layered = AutoMovieArchetypeEquineBreathing.layer(horse, ride.value, { gait: "walk" });
  assert.ok(layered.success);
  // At t = 0 the breath is full: phase 0, the ribcage out by the authored
  // 4 mm rest swing.
  const breath: AutoMovieArchetypeEquineBreathing.IBreath = layered.value.breath(0);
  assert.equal(breath.phase, 0);
  assert.equal(breath.depth, 0.004);
  const base = ride.value.at(0).archetype;
  const swollen = layered.value.at(0).archetype;

  const coat: IAutoMovieModelPart | undefined = base.parts.find((part: IAutoMovieModelPart): boolean => part.id === "skin");
  assert.ok(coat?.geometry.type === "mesh");
  const { positions, partSkin } = coat.geometry.mesh;
  assert.ok(partSkin !== undefined);
  const joint: number = partSkin.joints.indexOf("ribcage-breathing");
  assert.ok(joint >= 0);
  let outer: number = -1;
  for (let vertex: number = 0; vertex < positions.length / 3; ++vertex)
    if (partSkin.boneIndices[4 * vertex] === joint && partSkin.weights[4 * vertex] === 1 &&
        (outer === -1 || positions[3 * vertex]! > positions[3 * outer]!))
      outer = vertex;
  assert.ok(outer !== -1);
  const before: IAutoMovieRenderModelObject = AutoMovieRenderSceneLayout.buildModel(base);
  const after: IAutoMovieRenderModelObject = AutoMovieRenderSceneLayout.buildModel(swollen);
  const original: THREE.Object3D = before.parts.get("skin")!;
  const breathing: THREE.Object3D = after.parts.get("skin")!;
  assert.ok(AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(original));
  assert.ok(AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(breathing));
  const growth: number =
    breathing.getVertexPosition(outer, new THREE.Vector3()).x - original.getVertexPosition(outer, new THREE.Vector3()).x;
  // The displayed rest buffers use float32 positions.
  assert.ok(Math.abs(growth - 0.004) < 1e-6);
}
