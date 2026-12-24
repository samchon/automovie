import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieRenderSubject,
  IAutoMovieSemanticMask,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderSceneRenderMode,
  AutoMovieRenderSkinReadback,
  AutoMovieRenderSkinnedMesh,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
  type IAutoMovieRenderShapeMorphDelta,
  type IAutoMovieRenderSkinReadback,
} from "@automovie/render";
import * as THREE from "three";

import type { ISparseMorphWebGL2Report } from "./ISparseMorphWebGL2Report";
import type { IUploads } from "./IUploads";
import { countUploads } from "./countUploads";

/**
 * Exercise real WebGL2 rendering, shadow passes, multi-region CSR sparse morph
 * switching (`useProgram(null)`), RGBA16F normal deltas, worn + unskinned +
 * outline morph paths, post-`applyShape` (`positions` + `morphDeltas` +
 * `restTransforms` and `morphDeltas`-only) GPU readback parity, 1,000-step
 * `renderer.info.memory` leak invariance, and `compiler.film.inventory`
 * VRAM agreement up to a 60k-vertex master-LOD workload (#5149, #5154, #5151 B7).
 */
export function checkSparseMorphWebGL2(): ISparseMorphWebGL2Report {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
    antialias: false,
  });
  renderer.setSize(64, 64, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const gl: WebGLRenderingContext | WebGL2RenderingContext =
    renderer.getContext();
  const colorTarget: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(
    64,
    64,
  );
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };

  let glErrorCount: number = 0;
  function drainGlErrors(): number {
    let count: number = 0;
    while (gl.getError() !== gl.NO_ERROR) ++count;
    glErrorCount += count;
    return count;
  }

  function createMultiRegionFixture(
    scalePositions: number,
    scaleDeltas: number,
    spineY: number,
  ): IAutoMovieModel {
    const basePos: number[] = [
      -1.2, 0.2, 0, -0.8, 0.2, 0, -1.0, 0.6, 0, -0.2, 0.8, 0, 0.2, 0.8, 0, 0.0,
      1.2, 0, 0.8, 1.2, 0, 1.2, 1.2, 0, 1.0, 1.6, 0,
    ];
    const positions: number[] = basePos.map(
      (v: number): number => v * scalePositions,
    );
    const normals: number[] = [
      0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
      0, 1,
    ];
    const mesh: IAutoMovieMesh = {
      positions,
      normals,
      uvs: null,
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      targets: [
        {
          name: "regionA_lift",
          indices: new Uint32Array([3, 5]),
          positions: Float32Array.from(
            [0, 0.12, 0.04, 0, 0.08, -0.02],
            (x: number): number => x * scaleDeltas,
          ),
          normals: null,
        },
        {
          name: "regionA_wide",
          indices: new Uint32Array([4, 5]),
          positions: Float32Array.from(
            [0.09, 0, 0, -0.03, 0.05, 0.02],
            (x: number): number => x * scaleDeltas,
          ),
          normals: null,
        },
        {
          name: "regionB_brow",
          indices: new Uint32Array([6, 7, 8]),
          positions: Float32Array.from(
            [0.02, 0.06, 0.05, -0.02, 0.04, 0.05, 0, 0.1, 0.03],
            (x: number): number => x * scaleDeltas,
          ),
          normals: new Float32Array([0.125, 0, 0, -0.125, 0, 0, 0, 0.25, 0]),
        },
        {
          name: "regionB_cheek",
          indices: new Uint32Array([6, 8]),
          positions: Float32Array.from(
            [0.05, -0.03, 0.08, 0.01, 0.04, 0.04],
            (x: number): number => x * scaleDeltas,
          ),
          normals: new Float32Array([0, -0.125, 0, 0.25, 0, 0]),
        },
        {
          name: "regionB_jaw",
          indices: new Uint32Array([7, 8]),
          positions: Float32Array.from(
            [0, -0.07, 0.06, -0.04, -0.05, 0.02],
            (x: number): number => x * scaleDeltas,
          ),
          normals: null,
        },
      ],
      skin: {
        method: "dual-quaternion",
        joints: ["hips", "spine"],
        boneIndices: [
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0,
          0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
        ],
        weights: [
          1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.25, 0.75, 0, 0,
          1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
        ],
      },
    };
    return {
      id: "multi-region-actor",
      name: null,
      origin: "generated",
      asset: null,
      materials: [
        {
          id: "skin-mat",
          name: "skin-mat",
          baseColor: { r: 0.8, g: 0.7, b: 0.65, a: 1, hex: null },
          metallic: 0,
          roughness: 0.5,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      ],
      body: null,
      parts: [
        {
          id: "body",
          name: null,
          geometry: { type: "mesh", mesh },
          attachedBone: null,
          material: "skin-mat",
          transform: null,
        },
      ],
      skeleton: {
        id: "rig",
        bones: [
          { bone: "hips", parent: null, rest, constraint: null },
          {
            bone: "spine",
            parent: "hips",
            rest: {
              ...rest,
              translation: { x: 0, y: spineY, z: 0 },
            },
            constraint: null,
          },
        ],
      },
    };
  }

  function setMultiRegionWeights(
    instance: IAutoMovieRenderModelInstance,
    share: number = 1,
  ): void {
    const rootPart: THREE.Object3D = instance.model.parts.get("body")!;
    rootPart.traverse((obj: THREE.Object3D): void => {
      if (!(obj instanceof THREE.SkinnedMesh)) return;
      const dict = obj.morphTargetDictionary;
      const inf = obj.morphTargetInfluences;
      if (dict === undefined || inf === undefined) return;
      if (dict.regionA_lift !== undefined)
        inf[dict.regionA_lift] = 0.65 * share;
      if (dict.regionA_wide !== undefined) inf[dict.regionA_wide] = 0.4 * share;
      if (dict.regionB_brow !== undefined)
        inf[dict.regionB_brow] = 0.75 * share;
      if (dict.regionB_cheek !== undefined)
        inf[dict.regionB_cheek] = 0.5 * share;
      if (dict.regionB_jaw !== undefined) inf[dict.regionB_jaw] = 0.35 * share;
    });
  }

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  function measureInventoryMorphBytes(model: IAutoMovieModel): number {
    const subject: IAutoMovieRenderSubject = {
      scene: {
        id: "sparse-morph-scene",
        name: null,
        nodes: [
          {
            id: "actor-node",
            model: model.id,
            transform: rest,
            pose: null,
            motion: null,
          },
        ],
        cameras: [],
        lights: [],
      },
      models: [model],
    };
    const mask: IAutoMovieSemanticMask = {
      version: 2,
      protocol: "automovie.semantic-mask.v2",
      background: "#000000",
      entries: [],
      unaddressed: [],
      digest: "test",
    };
    const measured = compiler.film.inventory({
      subject,
      mask,
    });
    if (!measured.success || measured.value === null)
      throw new Error(
        "Failed to measure render inventory for sparse morph model.",
      );
    const row = measured.value.owners.find(
      (o): boolean =>
        o.owner === `model:${model.id}` &&
        o.source === `models["${model.id}"].morphs` &&
        o.metric === "textureBytes",
    );
    return row?.cost ?? 0;
  }

  const baseModel: IAutoMovieModel = createMultiRegionFixture(1.0, 1.0, 0.8);
  const prepared: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(baseModel);
  const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
  const reader: IAutoMovieRenderSkinReadback =
    AutoMovieRenderSkinReadback.prepare(instance.model);

  const reshapedModel: IAutoMovieModel = createMultiRegionFixture(
    1.25,
    1.5,
    1.05,
  );
  const freshPrepared: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(reshapedModel);
  const freshInstance: IAutoMovieRenderModelInstance =
    freshPrepared.instantiate();

  try {
    drainGlErrors();
    const bentPose: IAutoMoviePose = {
      skeleton: "rig",
      root: null,
      joints: [{ bone: "spine", flexion: 35, abduction: 15, twist: -20 }],
    };

    const scene: THREE.Scene = new THREE.Scene();
    scene.add(instance.model.object);
    instance.model.object.traverse((obj: THREE.Object3D): void => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    const light: THREE.DirectionalLight = new THREE.DirectionalLight(
      0xffffff,
      2.0,
    );
    light.position.set(1, 2, 3);
    light.castShadow = true;
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x404040));
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      1,
      0.1,
      20,
    );
    camera.position.set(0, 1.0, 4.0);
    camera.lookAt(0, 1.0, 0);

    instance.applyPose(bentPose);
    setMultiRegionWeights(instance);
    renderer.setRenderTarget(colorTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
    drainGlErrors();
    const pixels: Uint8Array = new Uint8Array(64 * 64 * 4);
    renderer.readRenderTargetPixels(colorTarget, 0, 0, 64, 64, pixels);
    let litNonEmptyPixels: number = 0;
    for (let i: number = 0; i < pixels.length; i += 4)
      if (pixels[i]! > 0 || pixels[i + 1]! > 0 || pixels[i + 2]! > 0)
        ++litNonEmptyPixels;

    let pieceCount: number = 0;
    let maxInitialGpuError: number = 0;
    reader.read(
      renderer,
      (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
        ++pieceCount;
        for (let i: number = 0; i < xyz.length / 3; ++i) {
          const gpu: THREE.Vector3 = new THREE.Vector3().fromArray(xyz, 3 * i);
          const cpu: THREE.Vector3 = piece.getVertexPosition(
            i,
            new THREE.Vector3(),
          );
          maxInitialGpuError = Math.max(
            maxInitialGpuError,
            gpu.distanceTo(cpu),
          );
        }
      },
    );
    drainGlErrors();

    const reshapedMesh: IAutoMovieMesh =
      reshapedModel.parts[0]!.geometry.type === "mesh"
        ? reshapedModel.parts[0]!.geometry.mesh
        : (() => {
            throw new Error("Expected mesh geometry");
          })();
    const shapeDeltas: IAutoMovieRenderShapeMorphDelta[] =
      reshapedMesh.targets!.map(
        (t): IAutoMovieRenderShapeMorphDelta => ({
          name: t.name,
          indices: t.indices ?? null,
          positions: t.positions,
          normals: t.normals,
        }),
      );
    const edgeHandle = AutoMovieRenderSceneRenderMode.apply(scene, "outline");
    let outlineGlError: number = 0;
    try {
      instance.applyShape({
        positions: new Map([["body", reshapedMesh.positions]]),
        normals: new Map([["body", reshapedMesh.normals!]]),
        morphDeltas: new Map([["body", shapeDeltas]]),
        restTransforms: {
          spine: {
            ...rest,
            translation: { x: 0, y: 1.05, z: 0 },
          },
        },
      });
      instance.applyPose(bentPose);
      setMultiRegionWeights(instance);
      // The scene is reshaped while the outline pass holds it. This draws the
      // depths, bodies and normals of its new geometry; the pass's drawer, which
      // makes lines of them and alone reads their width, does not run here.
      edgeHandle.update?.();
      renderer.setRenderTarget(colorTarget);
      renderer.render(scene, camera);
      outlineGlError = drainGlErrors();
    } finally {
      edgeHandle.restore();
    }
    freshInstance.applyPose(bentPose);
    setMultiRegionWeights(freshInstance);
    freshInstance.model.object.updateMatrixWorld(true);

    const freshPieces: THREE.SkinnedMesh[] = [];
    freshInstance.model.parts
      .get("body")!
      .traverse((obj: THREE.Object3D): void => {
        if (obj instanceof THREE.SkinnedMesh) freshPieces.push(obj);
      });
    let maxPostApplyShapeGpuError: number = 0;
    let maxPostApplyShapeVsFreshError: number = 0;
    let pieceIdx: number = 0;
    reader.read(
      renderer,
      (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
        const freshPiece: THREE.SkinnedMesh = freshPieces[pieceIdx++]!;
        for (let i: number = 0; i < xyz.length / 3; ++i) {
          const gpu: THREE.Vector3 = new THREE.Vector3().fromArray(xyz, 3 * i);
          const cpu: THREE.Vector3 = piece.getVertexPosition(
            i,
            new THREE.Vector3(),
          );
          const ref: THREE.Vector3 = freshPiece.getVertexPosition(
            i,
            new THREE.Vector3(),
          );
          maxPostApplyShapeGpuError = Math.max(
            maxPostApplyShapeGpuError,
            gpu.distanceTo(cpu),
          );
          maxPostApplyShapeVsFreshError = Math.max(
            maxPostApplyShapeVsFreshError,
            gpu.distanceTo(ref),
          );
        }
      },
    );
    drainGlErrors();

    const scaledOnlyDeltas: IAutoMovieRenderShapeMorphDelta[] =
      reshapedMesh.targets!.map(
        (t): IAutoMovieRenderShapeMorphDelta => ({
          name: t.name,
          indices: t.indices ?? null,
          positions: Float32Array.from(
            t.positions,
            (x: number): number => x * 1.3,
          ),
          normals: t.normals,
        }),
      );
    instance.applyShape({
      morphDeltas: new Map([["body", scaledOnlyDeltas]]),
    });
    let maxMorphDeltasOnlyGpuError: number = 0;
    reader.read(
      renderer,
      (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
        for (let i: number = 0; i < xyz.length / 3; ++i) {
          const gpu: THREE.Vector3 = new THREE.Vector3().fromArray(xyz, 3 * i);
          const cpu: THREE.Vector3 = piece.getVertexPosition(
            i,
            new THREE.Vector3(),
          );
          maxMorphDeltasOnlyGpuError = Math.max(
            maxMorphDeltasOnlyGpuError,
            gpu.distanceTo(cpu),
          );
        }
      },
    );
    drainGlErrors();

    const posScratch: Float32Array = Float32Array.from(reshapedMesh.positions);
    const deltaBuffers: Float32Array[] = reshapedMesh.targets!.map((t) =>
      Float32Array.from(t.positions),
    );
    const stepDeltas: IAutoMovieRenderShapeMorphDelta[] =
      reshapedMesh.targets!.map(
        (t, idx): IAutoMovieRenderShapeMorphDelta => ({
          name: t.name,
          indices: t.indices ?? null,
          positions: deltaBuffers[idx]!,
          normals: t.normals,
        }),
      );
    let memoryGeometriesStep0: number = 0;
    let memoryTexturesStep0: number = 0;
    let memoryGeometriesStep999: number = 0;
    let memoryTexturesStep999: number = 0;
    for (let step: number = 0; step < 1000; ++step) {
      const s: number = 0.9 + 0.2 * ((step % 20) / 19);
      for (let i: number = 0; i < posScratch.length; ++i)
        posScratch[i] = reshapedMesh.positions[i]! * s;
      for (let t: number = 0; t < deltaBuffers.length; ++t) {
        const src: ArrayLike<number> = reshapedMesh.targets![t]!.positions;
        const dst: Float32Array = deltaBuffers[t]!;
        for (let i: number = 0; i < src.length; ++i) dst[i] = src[i]! * s;
      }
      instance.applyShape({
        positions: new Map([["body", posScratch]]),
        morphDeltas: new Map([["body", stepDeltas]]),
        restTransforms: {
          spine: {
            ...rest,
            translation: { x: 0, y: 0.95 + 0.1 * ((step % 10) / 9), z: 0 },
          },
        },
      });
      if (step === 0 || step === 999) {
        renderer.setRenderTarget(colorTarget);
        renderer.render(scene, camera);
        drainGlErrors();
        if (step === 0) {
          memoryGeometriesStep0 = renderer.info.memory.geometries;
          memoryTexturesStep0 = renderer.info.memory.textures;
        } else {
          memoryGeometriesStep999 = renderer.info.memory.geometries;
          memoryTexturesStep999 = renderer.info.memory.textures;
        }
      }
    }

    // Count what one frame uploads when only the pose and the weights move,
    // and what it uploads when the shape changes too.
    const readUploads: () => IUploads = countUploads(gl);
    function drawFrame(pose: IAutoMoviePose, share: number): IUploads {
      instance.applyPose(pose);
      setMultiRegionWeights(instance, share);
      renderer.setRenderTarget(colorTarget);
      renderer.render(scene, camera);
      drainGlErrors();
      return readUploads();
    }
    drawFrame(bentPose, 1);
    const poseUploads: IUploads = drawFrame(
      {
        ...bentPose,
        joints: [{ bone: "spine", flexion: 10, abduction: 5, twist: 0 }],
      },
      0.5,
    );
    let writtenRestBytes: number = 0;
    let writtenMorphBytes: number = 0;
    instance.applyShape({
      positions: new Map([
        ["body", posScratch.map((x: number): number => 1.1 * x)],
      ]),
      morphDeltas: new Map([["body", scaledOnlyDeltas]]),
      onDiagnostics: ({ restUploadBytes, morphUploadBytes }): void => {
        writtenRestBytes = restUploadBytes;
        writtenMorphBytes = morphUploadBytes;
      },
    });
    const shapeUploads: IUploads = drawFrame(bentPose, 1);

    const wornModel: IAutoMovieModel = {
      id: "worn-webgl2",
      name: null,
      origin: "generated",
      asset: null,
      materials: [
        {
          id: "worn-mat",
          name: "worn-mat",
          baseColor: { r: 0.7, g: 0.7, b: 0.7, a: 1, hex: null },
          metallic: 0.1,
          roughness: 0.5,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
          wear: {
            seed: 5,
            angle: 30,
            layers: [
              {
                at: "convex",
                color: { r: 0.9, g: 0.9, b: 0.9, a: null, hex: null },
                roughness: 0.8,
                width: 0.05,
                amount: 0.5,
              },
            ],
          },
        },
      ],
      body: null,
      parts: [
        {
          id: "panel",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
              normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
              uvs: null,
              indices: [0, 1, 2, 0, 3, 1],
              skin: null,
              targets: [
                {
                  name: "shift",
                  indices: [0, 2],
                  positions: [0, 0, 0.2, 0, 0.1, 0],
                  normals: [0.125, 0, 0, 0, 0.125, 0],
                },
              ],
            },
          },
          attachedBone: null,
          material: "worn-mat",
          transform: null,
        },
      ],
      skeleton: null,
    };
    const wornBuilt = AutoMovieRenderSceneLayout.buildModel(wornModel);
    const wornScene: THREE.Scene = new THREE.Scene();
    wornScene.add(wornBuilt.object);
    wornScene.add(new THREE.DirectionalLight(0xffffff, 1));
    const wornMesh: THREE.Mesh = wornBuilt.parts.get("panel") as THREE.Mesh;
    wornMesh.morphTargetInfluences![0] = 0.5;
    renderer.setRenderTarget(colorTarget);
    renderer.render(wornScene, camera);
    const wornGlError: number = drainGlErrors();
    wornMesh.geometry.dispose();
    (wornMesh.material as THREE.Material).dispose();
    wornMesh.customDepthMaterial?.dispose();
    wornMesh.customDistanceMaterial?.dispose();

    const unskinnedModel: IAutoMovieModel = {
      ...wornModel,
      id: "unskinned-webgl2",
      materials: [],
      parts: [{ ...wornModel.parts[0]!, material: null }],
    };
    const unskinnedPrep = AutoMovieRenderPreparedModel.prepare(unskinnedModel);
    const unskinnedInst = unskinnedPrep.instantiate();
    const unskinnedScene: THREE.Scene = new THREE.Scene();
    unskinnedScene.add(unskinnedInst.model.object);
    unskinnedScene.add(new THREE.DirectionalLight(0xffffff, 1));
    const unskinnedMesh: THREE.Mesh = unskinnedInst.model.parts.get(
      "panel",
    ) as THREE.Mesh;
    unskinnedMesh.morphTargetInfluences![0] = 0.75;
    const clonedUnskinned: THREE.Mesh = unskinnedMesh.clone();
    const origCorner: THREE.Vector3 = unskinnedMesh.getVertexPosition(
      0,
      new THREE.Vector3(),
    );
    const clonedCorner: THREE.Vector3 = clonedUnskinned.getVertexPosition(
      0,
      new THREE.Vector3(),
    );
    const unskinnedCloneError: number = origCorner.distanceTo(clonedCorner);
    unskinnedScene.add(clonedUnskinned);
    renderer.setRenderTarget(colorTarget);
    renderer.render(unskinnedScene, camera);
    const unskinnedGlError: number = drainGlErrors();
    unskinnedInst.dispose();
    unskinnedPrep.dispose();

    // Dense 16-target head-height (y ~ 1.7 m) + 8-slot DQ skinning position/normal readback
    // and film indirect occlusion prepass verification (#5149, #5151 B7).
    const densePositions: number[] = [
      -0.12, 1.68, 0.0, 0.12, 1.68, 0.0, 0.0, 1.88, 0.04,
    ];
    const denseNormals: number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1];
    const denseWeights: number[] = [];
    const denseTargets: NonNullable<IAutoMovieMesh["targets"]> = [];
    for (let t: number = 0; t < 16; ++t) {
      const w: number = 0.2 + 0.04 * t;
      denseWeights.push(w);
      const sign: number = t % 2 === 0 ? 1 : -1;
      denseTargets.push({
        name: `face_dense_${t}`,
        indices: new Uint32Array([0, 1, 2]),
        positions: new Float32Array([
          sign * (0.002 + 0.0005 * t),
          0.003 + 0.0007 * t,
          0.004 - 0.0003 * t,
          -sign * (0.0015 + 0.0004 * t),
          0.0025 + 0.0006 * t,
          0.003 + 0.0002 * t,
          0.001 * sign,
          -0.002 + 0.0005 * t,
          0.005 - 0.0002 * t,
        ]),
        normals: new Float32Array([
          sign * 0.015625,
          0.0078125 * (1 + (t % 3)),
          -0.00390625,
          -sign * 0.015625,
          0.01171875,
          0.00390625,
          0.0078125 * sign,
          -0.0078125,
          0.015625,
        ]),
      });
    }
    const denseModel: IAutoMovieModel = {
      id: "dense-head-8slot",
      name: null,
      origin: "generated",
      asset: null,
      materials: [
        {
          id: "head-mat",
          name: "head-mat",
          baseColor: { r: 0.85, g: 0.72, b: 0.66, a: 1, hex: null },
          metallic: 0,
          roughness: 0.45,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      ],
      body: null,
      parts: [
        {
          id: "head",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: densePositions,
              normals: denseNormals,
              uvs: null,
              indices: [0, 1, 2],
              targets: denseTargets,
              skin: {
                method: "dual-quaternion",
                influences: 8,
                joints: ["hips", "spine"],
                boneIndices: [
                  0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0,
                  1, 0, 1,
                ],
                weights: [
                  0.25, 0.15, 0.1, 0.1, 0.15, 0.1, 0.08, 0.07, 0.2, 0.2, 0.1,
                  0.1, 0.1, 0.1, 0.1, 0.1, 0.15, 0.25, 0.1, 0.1, 0.1, 0.1, 0.1,
                  0.1,
                ],
              },
            },
          },
          attachedBone: null,
          material: "head-mat",
          transform: null,
        },
      ],
      skeleton: {
        id: "rig",
        bones: [
          { bone: "hips", parent: null, rest, constraint: null },
          {
            bone: "spine",
            parent: "hips",
            rest: { ...rest, translation: { x: 0, y: 1.2, z: 0 } },
            constraint: null,
          },
        ],
      },
    };
    const densePrep: IAutoMovieRenderPreparedModel =
      AutoMovieRenderPreparedModel.prepare(denseModel);
    const denseInst: IAutoMovieRenderModelInstance = densePrep.instantiate();
    const denseReader: IAutoMovieRenderSkinReadback =
      AutoMovieRenderSkinReadback.prepare(denseInst.model);
    const filmStage: AutoMovieRenderFilmIndirectStage =
      new AutoMovieRenderFilmIndirectStage();
    let maxDenseMultiTargetGpuError: number = 0;
    let maxNormalReadbackGpuError: number = 0;
    let filmOcclusionGlError: number = 0;
    let filmOcclusionLitPixels: number = 0;
    try {
      const densePose: IAutoMoviePose = {
        skeleton: "rig",
        root: null,
        joints: [{ bone: "spine", flexion: 30, abduction: -15, twist: 25 }],
      };
      denseInst.applyPose(densePose);
      const headMesh: THREE.SkinnedMesh = denseInst.model.parts.get(
        "head",
      ) as THREE.SkinnedMesh;
      for (let t: number = 0; t < denseWeights.length; ++t)
        headMesh.morphTargetInfluences![t] = denseWeights[t]!;

      denseReader.read(
        renderer,
        (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
          for (let i: number = 0; i < xyz.length / 3; ++i) {
            const gpu: THREE.Vector3 = new THREE.Vector3().fromArray(xyz, 3 * i);
            const cpu: THREE.Vector3 = piece.getVertexPosition(
              i,
              new THREE.Vector3(),
            );
            maxDenseMultiTargetGpuError = Math.max(
              maxDenseMultiTargetGpuError,
              gpu.distanceTo(cpu),
            );
          }
        },
      );
      denseReader.readNormals(
        renderer,
        (_id: string, piece: THREE.SkinnedMesh, nxyz: Float32Array): void => {
          if (!(piece instanceof AutoMovieRenderSkinnedMesh))
            throw new Error("Expected AutoMovieRenderSkinnedMesh in readNormals.");
          for (let i: number = 0; i < nxyz.length / 3; ++i) {
            let nx: number = denseNormals[3 * i]!;
            let ny: number = denseNormals[3 * i + 1]!;
            let nz: number = denseNormals[3 * i + 2]!;
            for (let t: number = 0; t < denseTargets.length; ++t) {
              const target = denseTargets[t]!;
              const w: number = denseWeights[t]!;
              const dn = target.normals!;
              nx +=
                w *
                THREE.DataUtils.fromHalfFloat(
                  THREE.DataUtils.toHalfFloat(dn[3 * i]!),
                );
              ny +=
                w *
                THREE.DataUtils.fromHalfFloat(
                  THREE.DataUtils.toHalfFloat(dn[3 * i + 1]!),
                );
              nz +=
                w *
                THREE.DataUtils.fromHalfFloat(
                  THREE.DataUtils.toHalfFloat(dn[3 * i + 2]!),
                );
            }
            const cpuNormal: THREE.Vector4 = piece.applyBoneTransform(
              i,
              new THREE.Vector4(nx, ny, nz, 0),
            );
            const err: number = Math.hypot(
              nxyz[3 * i]! - cpuNormal.x,
              nxyz[3 * i + 1]! - cpuNormal.y,
              nxyz[3 * i + 2]! - cpuNormal.z,
            );
            maxNormalReadbackGpuError = Math.max(maxNormalReadbackGpuError, err);
          }
        },
      );
      drainGlErrors();

      const filmScene: THREE.Scene = new THREE.Scene();
      filmScene.add(denseInst.model.object);
      const filmLight: THREE.DirectionalLight = new THREE.DirectionalLight(
        0xffffff,
        2.0,
      );
      filmLight.position.set(1, 2.5, 2.5);
      filmScene.add(filmLight);
      filmScene.add(new THREE.AmbientLight(0x606060));
      const filmCamera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        45,
        1,
        0.1,
        20,
      );
      filmCamera.position.set(0, 1.75, 1.2);
      filmCamera.lookAt(0, 1.75, 0);
      filmCamera.updateMatrixWorld(true);
      filmCamera.updateProjectionMatrix();

      renderer.setRenderTarget(colorTarget);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      filmStage.draw(
        {
          renderer,
          scene: filmScene,
          camera: filmCamera,
          optics: true,
          seconds: 0,
          width: 64,
          height: 64,
          sample: 0,
          shading: {
            occlusion: { radius: 0.4 },
          },
        },
        (): void => {
          renderer.render(filmScene, filmCamera);
        },
      );
      filmOcclusionGlError = drainGlErrors();
      const filmPixels: Uint8Array = new Uint8Array(64 * 64 * 4);
      renderer.readRenderTargetPixels(colorTarget, 0, 0, 64, 64, filmPixels);
      for (let i: number = 0; i < filmPixels.length; i += 4)
        if (
          filmPixels[i]! > 0 ||
          filmPixels[i + 1]! > 0 ||
          filmPixels[i + 2]! > 0
        )
          ++filmOcclusionLitPixels;
    } finally {
      filmStage.dispose();
      denseReader.dispose();
      denseInst.dispose();
      densePrep.dispose();
    }

    const preparedMorphBytes: number = prepared.morphBytes ?? -1;
    const groupMorphBytes: number = Number(
      instance.model.object.userData.automovieMorphBytes ?? -1,
    );
    const inventoryMorphBytes: number = measureInventoryMorphBytes(baseModel);

    const lodVerts: number = 60000;
    const lodTargets: IAutoMovieMesh["targets"] = [];
    // Every target moves this many vertices, and the first ones also turn
    // their normals.
    const lodTargetCount: number = 93;
    const lodNormalTargetCount: number = 12;
    const lodMoved: number = 500;
    for (let t: number = 0; t < lodTargetCount; ++t) {
      const idx: Uint32Array = new Uint32Array(lodMoved);
      const pos: Float32Array = new Float32Array(lodMoved * 3);
      for (let k: number = 0; k < lodMoved; ++k) {
        idx[k] = (t * 41 + k) % 12000;
        pos[3 * k + 1] = 0.002;
      }
      lodTargets.push({
        name: `face_${t}`,
        indices: idx,
        positions: pos,
        normals: t < lodNormalTargetCount ? pos : null,
      });
    }
    const lodMesh: IAutoMovieMesh = {
      positions: new Array<number>(lodVerts * 3).fill(0),
      normals: null,
      uvs: null,
      indices: null,
      targets: lodTargets,
      skin: null,
    };
    const lodModel: IAutoMovieModel = {
      id: "lod60k",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "body",
          name: null,
          geometry: { type: "mesh", mesh: lodMesh },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
      skeleton: null,
    };
    const lodPrepared: IAutoMovieRenderPreparedModel =
      AutoMovieRenderPreparedModel.prepare(lodModel);
    const lod60kMorphBytes: number = lodPrepared.morphBytes ?? -1;
    const lod60kInventoryMorphBytes: number = measureInventoryMorphBytes(
      lodModel,
    );
    lodPrepared.dispose();
    // A moved position takes four 32-bit floats and a turned normal four
    // 16-bit ones. Each of the two tables has a row start for every vertex and
    // one end. A table fills a square, so less than one side of it is empty.
    let lod60kLeastMorphBytes: number = 0;
    let lod60kMostMorphBytes: number = 0;
    for (const [texels, texelBytes] of [
      [lodTargetCount * lodMoved, 4 * Float32Array.BYTES_PER_ELEMENT],
      [lodNormalTargetCount * lodMoved, 4 * Uint16Array.BYTES_PER_ELEMENT],
      [lodVerts + 1, Uint32Array.BYTES_PER_ELEMENT],
      [lodVerts + 1, Uint32Array.BYTES_PER_ELEMENT],
    ] as const) {
      lod60kLeastMorphBytes += texels * texelBytes;
      lod60kMostMorphBytes +=
        (texels +
        Math.ceil(Math.sqrt(texels))) * texelBytes;
    }

    return {
      pieceCount,
      maxInitialGpuError,
      maxPostApplyShapeGpuError,
      maxPostApplyShapeVsFreshError,
      maxMorphDeltasOnlyGpuError,
      maxDenseMultiTargetGpuError,
      maxNormalReadbackGpuError,
      filmOcclusionGlError,
      filmOcclusionLitPixels,
      unskinnedCloneError,
      glErrorCount,
      litNonEmptyPixels,
      wornGlError,
      unskinnedGlError,
      outlineGlError,
      memoryGeometriesStep0,
      memoryGeometriesStep999,
      memoryTexturesStep0,
      memoryTexturesStep999,
      preparedMorphBytes,
      groupMorphBytes,
      inventoryMorphBytes,
      lod60kMorphBytes,
      lod60kInventoryMorphBytes,
      lod60kLeastMorphBytes,
      lod60kMostMorphBytes,
      poseUploads,
      shapeUploads,
      writtenRestBytes,
      writtenMorphBytes,
    };
  } finally {
    reader.dispose();
    instance.dispose();
    compiler.close();
    prepared.dispose();
    freshInstance.dispose();
    freshPrepared.dispose();
    renderer.setRenderTarget(null);
    colorTarget.dispose();
    renderer.dispose();
  }
}
