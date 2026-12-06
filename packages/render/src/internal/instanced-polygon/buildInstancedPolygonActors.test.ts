import * as THREE from "three";

import { createHumanPolygonFixture } from "../../../../../tooling/test-runner/src/support/human/createHumanPolygonFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildHumanPolygon } from "../polygon-body/buildHumanPolygon";
import { buildInstancedPolygonActors } from "./buildInstancedPolygonActors";
import { evaluateInstancedTrackPose } from "./evaluateInstancedTrackPose";
import type { IInstancedPolygonActorInput } from "./IInstancedPolygonActorInput";
import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();

/** Build a deterministic prepared display track moving the actor root along +X. */
function buildActorTrack(
  actorIndex: number,
  frames: number,
  order: readonly string[],
  rate: number = 24,
): IInstancedPolygonTrack {
  const rowsPerFrame: number = order.length + 1;
  const values: Float64Array = new Float64Array(frames * rowsPerFrame * 8);
  const openingByBone: Map<string, (typeof fixture.posed)[number]> = new Map(
    fixture.posed.map((p) => [p.bone, p]),
  );
  for (let f: number = 0; f < frames; ++f) {
    const t: number = f / rate;
    const baseFrame: number = f * rowsPerFrame * 8;
    for (let r: number = 0; r < order.length; ++r) {
      const p = openingByBone.get(order[r]!)!;
      const dst: number = baseFrame + r * 8;
      values[dst] = p.position[0];
      values[dst + 1] = p.position[1];
      values[dst + 2] = p.position[2];
      values[dst + 3] = 0;
      values[dst + 4] = p.rotation[0];
      values[dst + 5] = p.rotation[1];
      values[dst + 6] = p.rotation[2];
      values[dst + 7] = p.rotation[3];
    }
    const rootDst: number = baseFrame + order.length * 8;
    values[rootDst] = actorIndex * 1.5 + t;
    values[rootDst + 1] = 0;
    values[rootDst + 2] = (actorIndex % 10) * 1.2;
    values[rootDst + 3] = 0;
    values[rootDst + 4] = 0;
    values[rootDst + 5] = 0;
    values[rootDst + 6] = 0;
    values[rootDst + 7] = 1;
  }
  return {
    rate,
    start: 0,
    frames,
    offsets: [0],
    order,
    values,
  };
}

describe("buildInstancedPolygonActors", (): void => {
  test("batches 1, 10, 100 and 300 uniform actors into one InstancedMesh draw call with zero CPU part writes", (): void => {
    const sampleDrawing = buildHumanPolygon(fixture);
    const order: string[] = [...sampleDrawing.parts.keys()];
    sampleDrawing.dispose();

    for (const count of [1, 10, 100, 300]) {
      const actors: IInstancedPolygonActorInput[] = Array.from(
        { length: count },
        (_: unknown, i: number): IInstancedPolygonActorInput => ({
          id: `actor-${i}`,
          geometryKey: "std-body",
          opening: fixture,
          track: buildActorTrack(i, 6, order, 24),
        }),
      );
      const batch = buildInstancedPolygonActors(actors);
      try {
        assert.equal(batch.stats.mode, "instanced");
        assert.equal(batch.stats.actors, count);
        assert.equal(batch.stats.drawCalls, 1);
        assert.ok(batch.mesh instanceof THREE.InstancedMesh);
        const versionBefore: number = batch.mesh.instanceMatrix.version;
        for (let f: number = 0; f < 12; ++f) batch.update(f / 48);
        // Work-count guard (#4776): 0 CPU part writes and 0 instanceMatrix uploads during playback.
        assert.equal(batch.stats.cpuPartWrites, 0);
        assert.equal(batch.mesh.instanceMatrix.version, versionBefore);
        assert.equal(batch.uniforms.automovieTrackTime.value, 11 / 48);
      } finally {
        batch.dispose();
      }
    }
  });

  test("batches heterogeneous body dimensions into one BatchedMesh draw call and pages long takes", (): void => {
    const sampleDrawing = buildHumanPolygon(fixture);
    const order: string[] = [...sampleDrawing.parts.keys()];
    sampleDrawing.dispose();

    const widerOpening = {
      bones: fixture.bones.map((b) => ({ ...b, radius: b.radius * 1.15 })),
      posed: fixture.posed,
    };
    const actors: IInstancedPolygonActorInput[] = [
      {
        id: "hero-a",
        geometryKey: "body-a",
        opening: fixture,
        track: buildActorTrack(0, 10, order, 24),
        detailLevel: "full",
      },
      {
        id: "hero-b",
        geometryKey: "body-b",
        opening: widerOpening,
        track: buildActorTrack(1, 10, order, 24),
        detailLevel: "body",
      },
    ];
    // Force multi-page split with a tight byte budget per page.
    const batch = buildInstancedPolygonActors(actors, {
      maxTextureSize: 256,
      maxPageBytes: 8 * 1024,
    });
    try {
      assert.equal(batch.stats.mode, "batched");
      assert.equal(batch.stats.drawCalls, 1);
      assert.ok(batch.mesh instanceof THREE.BatchedMesh);
      assert.ok(batch.stats.pageCount > 1);
      assert.equal(batch.stats.activePage, 0);
      batch.update(9 / 24);
      assert.ok(batch.stats.activePage > 0);
      assert.equal(batch.stats.pageSwaps, 1);
      assert.equal(batch.stats.cpuPartWrites, 0);
      // Returning to frame 0 swaps back cleanly.
      batch.update(0);
      assert.equal(batch.stats.activePage, 0);
      assert.equal(batch.stats.pageSwaps, 2);
    } finally {
      batch.dispose();
    }
  });

  test("matches CPU buildHumanPolygon world part placements at exact and mid-frame instants", (): void => {
    const drawing = buildHumanPolygon(fixture);
    const order: string[] = [...drawing.parts.keys()];
    try {
      const track: IInstancedPolygonTrack = buildActorTrack(0, 5, order, 10);
      const evaluated = evaluateInstancedTrackPose(track, 0.25);
      // Compare against CPU per-part drawing posed at the exact evaluated pose + root.
      drawing.setPose({
        posed: fixture.posed.map((p) => {
          const matched = evaluated.parts.find((e) => e.bone === p.bone);
          return matched === undefined
            ? p
            : {
                bone: p.bone,
                position: [...matched.position] as [number, number, number],
                rotation: [...matched.rotation] as [number, number, number, number],
              };
        }),
        compression: evaluated.root.compression,
      });
      drawing.object.position.set(...evaluated.root.position);
      drawing.object.quaternion.set(...evaluated.root.rotation);
      drawing.object.updateMatrixWorld(true);

      const cpuWorld: THREE.Vector3 = new THREE.Vector3();
      const gpuWorld: THREE.Vector3 = new THREE.Vector3();
      const rootPos: THREE.Vector3 = new THREE.Vector3(...evaluated.root.position);
      const rootQuat: THREE.Quaternion = new THREE.Quaternion(...evaluated.root.rotation);
      const partPos: THREE.Vector3 = new THREE.Vector3();
      const partQuat: THREE.Quaternion = new THREE.Quaternion();
      for (const part of evaluated.parts) {
        const mesh: THREE.Mesh = drawing.parts.get(part.bone)!;
        const posAttr = mesh.geometry.getAttribute("position");
        const local: THREE.Vector3 = new THREE.Vector3(
          posAttr.getX(0),
          posAttr.getY(0),
          posAttr.getZ(0),
        );
        cpuWorld.copy(local).applyMatrix4(mesh.matrixWorld);
        partPos.set(...part.position);
        partQuat.set(...part.rotation);
        gpuWorld
          .copy(local)
          .applyQuaternion(partQuat)
          .add(partPos)
          .applyQuaternion(rootQuat)
          .add(rootPos);
        assert.ok(
          cpuWorld.distanceTo(gpuWorld) < 1e-6,
          `${part.bone} vertex mismatch: ${cpuWorld.distanceTo(gpuWorld)}`,
        );
      }
    } finally {
      drawing.dispose();
    }
  });
});
