import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** One synthetic marker on the chest follows the recovered spine pivot. */
export async function checkEditedExport(
  breadthMm: number,
  spineHeight: number,
): Promise<void> {
  const marker: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.25, 1.5, 0, 0, 1.5, 0],
    indices: [0, 1, 2],
    normals: null,
    uvs: null,
    skin: {
      joints: ["hips", "spine"],
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    },
    targets: [
      { name: "expand", indices: [1], positions: [0.125, 0, 0], normals: null },
    ],
  };
  const model: IAutoMovieModel = {
    id: "subject",
    name: null,
    origin: "generated",
    asset: null,
    body: null,
    materials: [],
    skeleton: {
      id: "rig",
      bones: [
        { bone: "hips", parent: null, rest: rest(0), constraint: null },
        { bone: "spine", parent: "hips", rest: rest(1), constraint: null },
      ],
    },
    parts: [
      {
        id: "chest",
        name: null,
        attachedBone: null,
        material: null,
        transform: null,
        geometry: { type: "mesh", mesh: marker },
      },
    ],
  };
  // Supply native glTF precision so the only rounding is the initial conversion to metres.
  const positions: Float64Array = Float64Array.from(marker.positions);
  positions[3] = Math.fround(breadthMm / 2000);
  const spine = rest(Math.fround(spineHeight));
  const delta = {
    name: "expand",
    indices: Uint32Array.of(1),
    positions: Float32Array.of(0.0625, 0, 0),
    normals: null,
  };
  const weights = Float64Array.of(0.5);
  const captured = AutoMovieExport.captureShape({
    model,
    revision: "first",
    weights,
    parts: [{ id: "chest", vertices: null }],
    captureBytes: 4096,
    frame: {
      positions,
      normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
      restTransforms: { spine },
      morphDeltas: [delta],
    },
  });
  if (!captured.success) assert.fail(JSON.stringify(captured.errors));
  const shape = captured.value;
  const admitted = AutoMovieExport.admit({
    request: {
      type: "model",
      model: model.id,
      revision: shape.revision,
      evaluation: { type: "rest" },
      target: {
        format: "glb",
        extensions: [],
        influences: 4,
        recipient: "Three.js",
      },
      required: ["geometry", "skin", "morph"],
      budgets: [],
      allow: [],
      limits: {
        outputBytes: 65536,
        captureBytes: shape.captureBytes,
        samples: 1,
      },
    },
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: shape.revision,
        basis: "right-handed-y-up",
        metersPerUnit: 1,
        captureBytes: shape.captureBytes,
        models: [shape.model],
        morphWeights: () => shape.weights,
        clips: [],
        production: null,
        resources: [],
        outcomes: [],
        scenes: [],
        release(): void {},
      }),
    },
  });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const pending = admitted.value.prepare();
  positions[3] = 0.375;
  spine.translation.y = 0.75;
  delta.positions[0] = 0.25;
  weights[0] = 1;
  const prepared = await pending;
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  try {
    const delivery = prepared.value.write();
    if (!delivery.success) assert.fail(JSON.stringify(delivery.errors));
    assert.ok(!delivery.value.cleanupError);
    const file = delivery.value.files.find(({ name }) => name.endsWith(".glb"));
    assert.ok(file);
    for (let load = 0; load < 2; ++load) {
      const { scene } = await new GLTFLoader().parseAsync(
        Uint8Array.from(file.bytes).buffer,
        "",
      );
      const mesh = scene.getObjectByProperty(
        "isSkinnedMesh",
        true,
      ) as THREE.SkinnedMesh | undefined;
      assert.ok(mesh);
      try {
        scene.updateMatrixWorld(true);
        // Float32 positions and inverse binds at metre scale allow a micrometre of error.
        const joint = mesh.geometry.getAttribute("skinIndex").getX(1);
        const inverse = mesh.skeleton.boneInverses[joint]!;
        const expected = new THREE.Matrix4().makeTranslation(
          0,
          -spineHeight,
          0,
        );
        for (const [i, value] of expected.elements.entries())
          assert.ok(Math.abs(inverse.elements[i]! - value) < 1e-6, `inverse bind component ${i}`);
        assert.ok(
          Math.abs(mesh.geometry.getAttribute("position").getX(1) - 0.18) < 1e-6,
        );
        assert.ok(Math.abs(mesh.morphTargetInfluences![0]! - 0.5) < 1e-6);
        assert.ok(
          Math.abs(mesh.geometry.morphAttributes.position![0]!.getX(1) - 0.0625) < 1e-6,
        );
        const point = new THREE.Vector3();
        const x = 0.18 + 0.5 * 0.0625;
        assert.ok(
          mesh.getVertexPosition(1, point).distanceTo(new THREE.Vector3(x, 1.5, 0)) < 1e-6,
        );
        mesh.skeleton.bones[joint]!.rotation.z = Math.PI / 2;
        scene.updateMatrixWorld(true);
        const rotated = new THREE.Vector3(
          spineHeight - 1.5,
          spineHeight + x,
          0,
        );
        assert.ok(mesh.getVertexPosition(1, point).distanceTo(rotated) < 1e-6);
      } finally {
        mesh.skeleton.dispose();
        mesh.geometry.dispose();
        for (const material of [mesh.material].flat()) material.dispose();
      }
    }
  } finally {
    prepared.value.dispose();
  }
}

function rest(y: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}
