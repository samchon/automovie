import { nclose } from "@automovie/config";
import { AutoMovieExport } from "@automovie/exchange";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { isMorphRegionMesh } from "./isMorphRegionMesh";
import { prepareSceneModel } from "./prepareSceneModel";

// The first point on the top ring belongs entirely to the spine.
const tip = 16 * 16;

function sample(instance: IAutoMovieRenderModelInstance, weight: number, flexion: number): THREE.Vector3 {
  const part = instance.model.parts.get("tube");
  assert.ok(part instanceof THREE.SkinnedMesh);
  const piece = [part, ...part.children.filter(isMorphRegionMesh)].find(
    (mesh) => mesh.morphTargetDictionary?.flare !== undefined,
  );
  assert.ok(piece);
  const source: Int32Array | undefined = piece.geometry.userData.automovieSourceVertices;
  const local = source?.indexOf(tip) ?? tip;
  assert.ok(local >= 0);
  assert.ok(nclose(piece.geometry.getAttribute("normal").getX(local), 1, 1e-7));
  piece.morphTargetInfluences![piece.morphTargetDictionary!.flare!] = weight;
  instance.applyPose({
    skeleton: "tube-rig", root: null,
    joints: [{ bone: "spine", flexion, abduction: null, twist: null }],
  });
  instance.model.object.updateMatrixWorld(true);
  return piece.getVertexPosition(local, new THREE.Vector3());
}

test("independent loads retain the edited bind and expression after the provider reuses its frame", () => {
  const model = createSkinnedTubeModel();
  const geometry = model.parts[0]!.geometry;
  assert.equal(geometry.type, "mesh");
  const mesh = geometry.mesh;
  mesh.targets = [{ name: "flare", indices: [tip], positions: [0.01, 0, 0], normals: null }];
  const positions = Float64Array.from(mesh.positions);
  const normals = Float64Array.from(mesh.normals!);
  const spine = structuredClone(model.skeleton!.bones[1]!.rest);
  const flexion = { sign: 1 as const, neutral: 0 };
  const delta = { name: "flare", indices: Uint32Array.of(tip), positions: new Float32Array(3), normals: null };
  const weights = new Float64Array(1);
  const frame = {
    positions, normals, restTransforms: { spine }, restFrames: { spine: { flexion } }, morphDeltas: [delta],
  };
  const template = prepareSceneModel(model);
  const live = template.instantiate();
  function edit(revision: string, pivot: number, radius: number, flare: number, weight: number) {
    spine.translation.y = pivot;
    positions[3 * tip] = radius;
    delta.positions[0] = flare;
    weights[0] = weight;
    live.applyShape({
      positions: new Map([["tube", positions]]), normals: new Map([["tube", normals]]),
      restTransforms: frame.restTransforms, restFrames: frame.restFrames,
      morphDeltas: new Map([["tube", frame.morphDeltas]]),
    });
    const captured = AutoMovieExport.captureShape({
      revision, frame, weights, model, parts: [{ id: "tube", vertices: null }], captureBytes: 65536,
    });
    if (!captured.success) assert.fail(JSON.stringify(captured.errors));
    return { shape: captured.value, posed: sample(live, weight, 45) };
  }
  try {
    const a = edit("a", 1.25, 0.3, 0.08, 0.5);
    const b = edit("b", 0.75, 0.4, 0.12, 0.25);
    const again = edit("a2", 1.25, 0.3, 0.08, 0.5);
    positions.fill(NaN);
    normals.fill(NaN);
    delta.positions.fill(NaN);
    delta.indices.fill(0);
    spine.translation.y = NaN;
    flexion.neutral = 30;
    weights.fill(NaN);
    // Float32 attributes and skinning round at metre scale.
    assert.ok(a.posed.distanceTo(again.posed) < 1e-6);
    assert.ok(a.posed.distanceTo(b.posed) > 0.1);
    for (const [{ shape, posed }, pivot, x] of [[a, 1.25, 0.34], [b, 0.75, 0.43], [again, 1.25, 0.34]] as const) {
      assert.ok(nclose(shape.restFrames.spine!.flexion!.neutral, 0, 0));
      const loaded = prepareSceneModel(shape.model);
      const instance = loaded.instantiate();
      try {
        const part = instance.model.parts.get("tube");
        assert.ok(part instanceof THREE.SkinnedMesh);
        assert.ok(nclose(part.skeleton.boneInverses[1]!.elements[13]!, -pivot, 1e-7));
        assert.ok(sample(instance, shape.weights[0]!, 0).distanceTo(new THREE.Vector3(x, 2, 0)) < 1e-6);
        assert.ok(sample(instance, shape.weights[0]!, 45).distanceTo(posed) < 1e-6);
      } finally {
        instance.dispose();
        loaded.dispose(true);
      }
    }
  } finally {
    live.dispose();
    template.dispose(true);
  }
});
