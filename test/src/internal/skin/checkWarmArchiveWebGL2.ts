import { AutoMovieCoreRenderMeasure } from "@automovie/core";
import {
  AutoMovieHumanPreparedSkin,
  type AutoMovieHumanParametricShape,
} from "@automovie/human";
import type {
  IAutoMovieExpression,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePose,
  IAutoMovieRenderSubject,
  IAutoMovieSemanticMask,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneMotion,
  AutoMovieRenderSkinReadback,
  AutoMovieRenderSkinnedMesh,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
  type IAutoMovieRenderShapeMorphDelta,
  type IAutoMovieRenderSkinReadback,
} from "@automovie/render";
import * as THREE from "three";

import type { IPreparedMeshBuffers } from "../../../../packages/human/src/internal/skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../../../../packages/human/src/internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IWarmArchiveParametricDriver } from "./IWarmArchiveParametricDriver";
import type { IWarmArchiveParametricMetrics } from "./IWarmArchiveParametricMetrics";
import type { IWarmArchiveWebGL2Report } from "./IWarmArchiveWebGL2Report";

const MAX_DECODE_BYTES: number = 1024 * 1024 * 1024;
const APPLY_SHAPE_STEPS: number = 10;
const PARAMETRIC_STEPS: number = 10;
const APPLY_POSE_FRAMES: number = 10;

/**
 * Specimen-agnostic WebGL2 verifier for any already-prepared warm human skin
 * archive (#5149, #5152, #5154).
 *
 * Every drag step consumes its updated geometry through `applyPose`, world
 * matrix update, and `renderer.render`, while keeping float32 GPU readback
 * (`AutoMovieRenderSkinReadback`) outside per-frame latency timers and
 * reporting both mean and worst-step (`Max`) metrics for CPU and GPU
 * submission boundaries separately.
 */
export async function checkWarmArchiveWebGL2(
  archiveUrl: string,
  expectedIdentity: string,
  parametricDriver?: IWarmArchiveParametricDriver,
): Promise<IWarmArchiveWebGL2Report> {
  const response: Response = await fetch(archiveUrl, { cache: "no-store" });
  if (!response.ok)
    throw new Error(
      `Failed to fetch warm skin archive at ${archiveUrl}: HTTP ${response.status}`,
    );
  const bytes: Uint8Array = new Uint8Array(await response.arrayBuffer());
  const archiveBytes: number = bytes.byteLength;

  const decodeStart: number = performance.now();
  const preparedSkin: IAutoMovieHumanPreparedSkin =
    AutoMovieHumanPreparedSkin.decode(bytes, expectedIdentity, MAX_DECODE_BYTES);
  const decodeMs: number = performance.now() - decodeStart;

  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    preparedSkin.bodyMesh,
  );
  if (buffers?.positions === undefined)
    throw new Error(
      "Decoded warm skin body mesh is missing unboxed Float32Array positions.",
    );
  const baseBodyPositions: Float32Array = buffers.positions;
  const bodyVertices: number = baseBodyPositions.length / 3;
  const morphTargetCount: number = preparedSkin.bodyMesh.targets?.length ?? 0;

  const bodyPart: IAutoMovieModelPart | undefined =
    preparedSkin.model.parts.find(
      (part: IAutoMovieModelPart): boolean =>
        part.geometry.type === "mesh" &&
        part.geometry.mesh === preparedSkin.bodyMesh,
    );
  if (bodyPart === undefined)
    throw new Error("Decoded warm skin model is missing its body part.");

  const prepareStart: number = performance.now();
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(preparedSkin.model);
  const prepareMs: number = performance.now() - prepareStart;

  const instantiateStart: number = performance.now();
  const instance: IAutoMovieRenderModelInstance = template.instantiate(
    preparedSkin.jointAxes,
    preparedSkin.restFrames,
  );
  const instantiateMs: number = performance.now() - instantiateStart;

  const reader: IAutoMovieRenderSkinReadback =
    AutoMovieRenderSkinReadback.prepare(instance.model);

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

  let glErrorCount: number = 0;
  function drainGlErrors(): number {
    let count: number = 0;
    while (gl.getError() !== gl.NO_ERROR) ++count;
    glErrorCount += count;
    return count;
  }

  try {
    drainGlErrors();
    const rootGroup: THREE.Group = new THREE.Group();
    rootGroup.rotation.y = -Math.PI / 2;
    rootGroup.add(instance.model.object);

    const scene: THREE.Scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const keyLight: THREE.DirectionalLight = new THREE.DirectionalLight(
      0xffffff,
      1.65,
    );
    keyLight.position.set(1.5, 3, 2.5);
    scene.add(keyLight, keyLight.target, rootGroup);

    const activeExpression: IAutoMovieExpression = {
      preset: "neutral",
      intensity: 0,
      blendshapes: [
        { channel: "jawOpen", weight: 0.4 },
        { channel: "mouthSmileLeft", weight: 0.5 },
        { channel: "mouthSmileRight", weight: 0.45 },
        { channel: "browInnerUp", weight: 0.3 },
      ],
    };
    const activeVisemes: IAutoMovieHumanVisemeWeights = { aa: 0.5 };
    const activePose: IAutoMoviePose = {
      skeleton: preparedSkin.skeleton.id,
      root: null,
      joints: [
        { bone: "leftLowerArm", flexion: 60, abduction: 0, twist: 0 },
        { bone: "rightLowerArm", flexion: 35, abduction: 0, twist: 0 },
      ],
    };

    AutoMovieRenderSceneMotion.applyExpression(
      instance.model,
      activeExpression,
      activeVisemes,
    );
    instance.applyPose(activePose);
    rootGroup.updateMatrixWorld(true);

    // Verify conservative O(J + T_active) culling spheres succeed without CPU
    // vertex skinning on every split PosedSkinnedMesh piece while active
    // sparse morph targets and pose articulation are live.
    let cullingExactFallbacks: number = 0;
    const framingBox: THREE.Box3 = new THREE.Box3();
    instance.model.object.traverse((obj: THREE.Object3D): void => {
      if (!(obj instanceof AutoMovieRenderSkinnedMesh)) return;
      const sphere: THREE.Sphere | null = obj.readBoundingSphere(
        (): boolean => {
          ++cullingExactFallbacks;
          return true;
        },
      );
      if (sphere === null || sphere.isEmpty())
        throw new Error(`Empty culling sphere on skinned piece ${obj.name}`);
      const worldSphere: THREE.Sphere = sphere
        .clone()
        .applyMatrix4(obj.matrixWorld);
      framingBox.expandByPoint(
        new THREE.Vector3(
          worldSphere.center.x - worldSphere.radius,
          worldSphere.center.y - worldSphere.radius,
          worldSphere.center.z - worldSphere.radius,
        ),
      );
      framingBox.expandByPoint(
        new THREE.Vector3(
          worldSphere.center.x + worldSphere.radius,
          worldSphere.center.y + worldSphere.radius,
          worldSphere.center.z + worldSphere.radius,
        ),
      );
    });

    const centre: THREE.Vector3 = framingBox.getCenter(new THREE.Vector3());
    const diagonal: number = Math.max(
      0.5,
      framingBox.getSize(new THREE.Vector3()).length(),
    );
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      35,
      1,
      0.05,
      diagonal * 10,
    );
    camera.position.set(centre.x, centre.y, centre.z + diagonal * 1.4);
    camera.lookAt(centre);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    renderer.setRenderTarget(colorTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
    drainGlErrors();

    const pixels: Uint8Array = new Uint8Array(64 * 64 * 4);
    renderer.readRenderTargetPixels(colorTarget, 0, 0, 64, 64, pixels);
    let litNonEmptyPixels: number = 0;
    for (let i: number = 0; i < pixels.length; i += 4) {
      if (pixels[i]! > 0 || pixels[i + 1]! > 0 || pixels[i + 2]! > 0)
        ++litNonEmptyPixels;
    }

    let pieceCount: number = 0;
    let maxInitialGpuError: number = 0;
    const gpuPoint: THREE.Vector3 = new THREE.Vector3();
    const cpuPoint: THREE.Vector3 = new THREE.Vector3();
    const initialReadbackStart: number = performance.now();
    reader.read(
      renderer,
      (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
        ++pieceCount;
        const vertexCount: number = xyz.length / 3;
        for (let i: number = 0; i < vertexCount; ++i) {
          gpuPoint.fromArray(xyz, 3 * i);
          piece.getVertexPosition(i, cpuPoint);
          const error: number = gpuPoint.distanceTo(cpuPoint);
          if (error > maxInitialGpuError) maxInitialGpuError = error;
        }
      },
    );
    const initialReadbackMs: number = performance.now() - initialReadbackStart;
    drainGlErrors();

    // Measure warm playback frame cost across active expression + pose sweeps.
    let applyPoseTotalMs: number = 0;
    let applyPoseMaxMs: number = 0;
    for (let frame: number = 0; frame < APPLY_POSE_FRAMES; ++frame) {
      const t: number = frame / (APPLY_POSE_FRAMES - 1);
      const frameStart: number = performance.now();
      AutoMovieRenderSceneMotion.applyExpression(
        instance.model,
        {
          preset: "neutral",
          intensity: 0,
          blendshapes: [
            { channel: "jawOpen", weight: 0.25 + 0.35 * t },
            { channel: "mouthSmileLeft", weight: 0.3 + 0.4 * t },
            { channel: "mouthSmileRight", weight: 0.3 + 0.35 * t },
            { channel: "browInnerUp", weight: 0.2 + 0.25 * t },
          ],
        },
        { aa: 0.3 + 0.4 * t },
      );
      instance.applyPose({
        skeleton: preparedSkin.skeleton.id,
        root: null,
        joints: [
          { bone: "leftLowerArm", flexion: 45 + 30 * t, abduction: 0, twist: 0 },
          { bone: "rightLowerArm", flexion: 25 + 25 * t, abduction: 0, twist: 0 },
        ],
      });
      const elapsed: number = performance.now() - frameStart;
      applyPoseTotalMs += elapsed;
      if (elapsed > applyPoseMaxMs) applyPoseMaxMs = elapsed;
    }
    const applyPoseAvgMs: number = applyPoseTotalMs / APPLY_POSE_FRAMES;

    // Standalone live applyShape drag: every step consumes the updated shape
    // via applyPose + updateMatrixWorld + renderer.render, with separate CPU,
    // GPU submission, and out-of-loop readback boundaries.
    const posScratch: Float32Array = new Float32Array(baseBodyPositions.length);
    const baseBodyNormals: Float32Array | undefined = buffers.normals;
    const spineBone:
      | IAutoMovieHumanPreparedSkin["skeleton"]["bones"][number]
      | undefined = preparedSkin.skeleton.bones.find(
      (
        bone: IAutoMovieHumanPreparedSkin["skeleton"]["bones"][number],
      ): boolean => bone.bone === "spine",
    );
    const baseSpineRest: IAutoMovieTransform | undefined = spineBone?.rest;
    const sampleTarget: IAutoMovieMeshMorphTarget | undefined =
      pickSparseTargetForUpdate(preparedSkin.bodyMesh);
    const targetPosScratch: Float32Array | null =
      sampleTarget !== undefined
        ? new Float32Array(sampleTarget.positions.length)
        : null;

    let applyShapeFirstStepMs: number = 0;
    let applyShapeCpuSteadyTotalMs: number = 0;
    let applyShapeCpuSteadyMaxMs: number = 0;
    let applyShapeGpuSteadyTotalMs: number = 0;
    let applyShapeGpuSteadyMaxMs: number = 0;
    let applyShapeFrameSteadyTotalMs: number = 0;
    let applyShapeFrameSteadyMaxMs: number = 0;
    let applyShapeAllStepsMaxMs: number = 0;
    let memoryGeometriesStep0: number = 0;
    let memoryTexturesStep0: number = 0;
    let memoryGeometriesStepLast: number = 0;
    let memoryTexturesStepLast: number = 0;

    for (let step: number = 0; step < APPLY_SHAPE_STEPS; ++step) {
      const yShift: number = 0.0015 * (step + 1);
      for (let i: number = 0; i < baseBodyPositions.length; i += 3) {
        posScratch[i] = baseBodyPositions[i]!;
        posScratch[i + 1] = baseBodyPositions[i + 1]! + yShift;
        posScratch[i + 2] = baseBodyPositions[i + 2]!;
      }

      let morphDeltas:
        | ReadonlyMap<string, readonly IAutoMovieRenderShapeMorphDelta[]>
        | undefined;
      if (sampleTarget !== undefined && targetPosScratch !== null) {
        const scale: number = 1 + 0.02 * (step + 1);
        for (let i: number = 0; i < targetPosScratch.length; ++i)
          targetPosScratch[i] = sampleTarget.positions[i]! * scale;
        morphDeltas = new Map<
          string,
          readonly IAutoMovieRenderShapeMorphDelta[]
        >([
          [
            bodyPart.id,
            [
              {
                name: sampleTarget.name,
                indices: sampleTarget.indices ?? null,
                positions: targetPosScratch,
                normals: sampleTarget.normals,
              },
            ],
          ],
        ]);
      }

      const restTransforms:
        | { readonly spine: IAutoMovieTransform }
        | undefined =
        baseSpineRest === undefined
          ? undefined
          : {
              spine: {
                ...baseSpineRest,
                translation: {
                  x: baseSpineRest.translation.x,
                  y: baseSpineRest.translation.y + yShift,
                  z: baseSpineRest.translation.z,
                },
              },
            };

      const cpuStart: number = performance.now();
      instance.applyShape({
        positions: new Map<string, ArrayLike<number>>([
          [bodyPart.id, posScratch],
        ]),
        ...(baseBodyNormals === undefined
          ? {}
          : {
              normals: new Map<string, ArrayLike<number>>([
                [bodyPart.id, baseBodyNormals],
              ]),
            }),
        ...(morphDeltas === undefined ? {} : { morphDeltas }),
        ...(restTransforms === undefined ? {} : { restTransforms }),
      });
      instance.applyPose(activePose);
      rootGroup.updateMatrixWorld(true);
      const gpuStart: number = performance.now();
      renderer.setRenderTarget(colorTarget);
      renderer.render(scene, camera);
      const stepEnd: number = performance.now();
      drainGlErrors();

      const cpuMs: number = gpuStart - cpuStart;
      const gpuMs: number = stepEnd - gpuStart;
      const frameMs: number = stepEnd - cpuStart;
      if (frameMs > applyShapeAllStepsMaxMs) applyShapeAllStepsMaxMs = frameMs;
      if (step === 0) {
        applyShapeFirstStepMs = frameMs;
        memoryGeometriesStep0 = renderer.info.memory.geometries;
        memoryTexturesStep0 = renderer.info.memory.textures;
      } else {
        applyShapeCpuSteadyTotalMs += cpuMs;
        if (cpuMs > applyShapeCpuSteadyMaxMs) applyShapeCpuSteadyMaxMs = cpuMs;
        applyShapeGpuSteadyTotalMs += gpuMs;
        if (gpuMs > applyShapeGpuSteadyMaxMs) applyShapeGpuSteadyMaxMs = gpuMs;
        applyShapeFrameSteadyTotalMs += frameMs;
        if (frameMs > applyShapeFrameSteadyMaxMs)
          applyShapeFrameSteadyMaxMs = frameMs;
        if (step === APPLY_SHAPE_STEPS - 1) {
          memoryGeometriesStepLast = renderer.info.memory.geometries;
          memoryTexturesStepLast = renderer.info.memory.textures;
        }
      }
    }
    const steadyStandaloneCount: number = Math.max(1, APPLY_SHAPE_STEPS - 1);
    const applyShapeCpuAvgMs: number =
      applyShapeCpuSteadyTotalMs / steadyStandaloneCount;
    const applyShapeGpuSubmitAvgMs: number =
      applyShapeGpuSteadyTotalMs / steadyStandaloneCount;
    const applyShapeFrameAvgMs: number =
      applyShapeFrameSteadyTotalMs / steadyStandaloneCount;

    let maxPostApplyShapeGpuError: number = 0;
    const standaloneReadbackStart: number = performance.now();
    reader.read(
      renderer,
      (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
        const vertexCount: number = xyz.length / 3;
        for (let i: number = 0; i < vertexCount; ++i) {
          gpuPoint.fromArray(xyz, 3 * i);
          piece.getVertexPosition(i, cpuPoint);
          const error: number = gpuPoint.distanceTo(cpuPoint);
          if (error > maxPostApplyShapeGpuError)
            maxPostApplyShapeGpuError = error;
        }
      },
    );
    const applyShapeReadbackMs: number =
      performance.now() - standaloneReadbackStart;
    drainGlErrors();

    // Optional end-to-end #5154 AutoMovieHumanParametricShape verification on a
    // clean sibling instance from the same prepared template.
    let parametric: IWarmArchiveParametricMetrics | null = null;
    if (parametricDriver !== undefined) {
      const driver = parametricDriver.prepare(preparedSkin);
      const neutralFrame: AutoMovieHumanParametricShape.IFrame =
        driver.evaluateNeutral();
      let neutralIdentityExact: boolean =
        neutralFrame.identity === true &&
        neutralFrame.positions.length === baseBodyPositions.length;
      if (neutralIdentityExact) {
        for (let i: number = 0; i < baseBodyPositions.length; ++i) {
          if (!Object.is(neutralFrame.positions[i], baseBodyPositions[i])) {
            neutralIdentityExact = false;
            break;
          }
        }
      }

      const parametricInstance: IAutoMovieRenderModelInstance =
        template.instantiate(preparedSkin.jointAxes, preparedSkin.restFrames);
      const parametricReader: IAutoMovieRenderSkinReadback =
        AutoMovieRenderSkinReadback.prepare(parametricInstance.model);
      const parametricGroup: THREE.Group = new THREE.Group();
      parametricGroup.rotation.y = -Math.PI / 2;
      parametricGroup.add(parametricInstance.model.object);
      const parametricKeyLight: THREE.DirectionalLight = keyLight.clone();
      const parametricScene: THREE.Scene = new THREE.Scene();
      parametricScene.add(
        new THREE.AmbientLight(0xffffff, 0.55),
        parametricKeyLight,
        parametricKeyLight.target,
        parametricGroup,
      );

      try {
        AutoMovieRenderSceneMotion.applyExpression(
          parametricInstance.model,
          activeExpression,
          activeVisemes,
        );
        parametricInstance.applyPose(activePose);
        parametricGroup.updateMatrixWorld(true);

        // Snapshot initial neutral posed GPU coordinates across all pieces so
        // restore verification proves return to the exact initial posed surface.
        const initialParametricGpuSnapshot: Float32Array[] = [];
        parametricReader.read(
          renderer,
          (_id: string, _piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
            initialParametricGpuSnapshot.push(Float32Array.from(xyz));
          },
        );
        drainGlErrors();

        let evaluateTotalMs: number = 0;
        let evaluateMaxMs: number = 0;
        let applyShapeSteadyTotalMs: number = 0;
        let applyShapeSteadyMaxMs: number = 0;
        let applyShapeAllStepsMaxMs: number = 0;
        let cpuSteadyTotalMs: number = 0;
        let cpuSteadyMaxMs: number = 0;
        let cpuAllStepsMaxMs: number = 0;
        let gpuSteadyTotalMs: number = 0;
        let gpuSteadyMaxMs: number = 0;
        let firstStepEndToEndMs: number = 0;
        let steadyEndToEndTotalMs: number = 0;
        let steadyEndToEndMaxMs: number = 0;
        let allStepsEndToEndMaxMs: number = 0;
        let memoryGeometriesStep1: number = 0;
        let memoryTexturesStep1: number = 0;
        let memoryGeometriesStepLastP: number = 0;
        let memoryTexturesStepLastP: number = 0;
        let lastFrame: AutoMovieHumanParametricShape.IFrame = neutralFrame;

        for (let step: number = 1; step <= PARAMETRIC_STEPS; ++step) {
          const t0: number = performance.now();
          const frame: AutoMovieHumanParametricShape.IFrame =
            driver.evaluateStep(step, PARAMETRIC_STEPS);
          const tEval: number = performance.now();

          parametricInstance.applyShape({
            positions: new Map<string, ArrayLike<number>>([
              [bodyPart.id, frame.positions],
            ]),
            normals: new Map<string, ArrayLike<number>>([
              [bodyPart.id, frame.normals],
            ]),
            ...(frame.morphDeltas === undefined
              ? {}
              : {
                  morphDeltas: new Map<
                    string,
                    readonly IAutoMovieRenderShapeMorphDelta[]
                  >([[bodyPart.id, frame.morphDeltas]]),
                }),
            ...(frame.restTransforms === undefined
              ? {}
              : { restTransforms: frame.restTransforms }),
            ...(frame.restFrames === undefined
              ? {}
              : { restFrames: frame.restFrames }),
          });
          const tApply: number = performance.now();

          parametricInstance.applyPose(activePose);
          parametricGroup.updateMatrixWorld(true);
          const tGpuStart: number = performance.now();
          renderer.setRenderTarget(colorTarget);
          renderer.render(parametricScene, camera);
          const tEnd: number = performance.now();
          drainGlErrors();

          const evalMs: number = tEval - t0;
          const applyMs: number = tApply - tEval;
          const cpuMs: number = tGpuStart - t0;
          const gpuMs: number = tEnd - tGpuStart;
          const totalMs: number = tEnd - t0;

          evaluateTotalMs += evalMs;
          if (evalMs > evaluateMaxMs) evaluateMaxMs = evalMs;
          if (applyMs > applyShapeAllStepsMaxMs)
            applyShapeAllStepsMaxMs = applyMs;
          if (cpuMs > cpuAllStepsMaxMs) cpuAllStepsMaxMs = cpuMs;
          if (totalMs > allStepsEndToEndMaxMs) allStepsEndToEndMaxMs = totalMs;

          if (step === 1) {
            firstStepEndToEndMs = totalMs;
            memoryGeometriesStep1 = renderer.info.memory.geometries;
            memoryTexturesStep1 = renderer.info.memory.textures;
          } else {
            applyShapeSteadyTotalMs += applyMs;
            if (applyMs > applyShapeSteadyMaxMs)
              applyShapeSteadyMaxMs = applyMs;
            cpuSteadyTotalMs += cpuMs;
            if (cpuMs > cpuSteadyMaxMs) cpuSteadyMaxMs = cpuMs;
            gpuSteadyTotalMs += gpuMs;
            if (gpuMs > gpuSteadyMaxMs) gpuSteadyMaxMs = gpuMs;
            steadyEndToEndTotalMs += totalMs;
            if (totalMs > steadyEndToEndMaxMs) steadyEndToEndMaxMs = totalMs;
            if (step === PARAMETRIC_STEPS) {
              memoryGeometriesStepLastP = renderer.info.memory.geometries;
              memoryTexturesStepLastP = renderer.info.memory.textures;
            }
          }
          lastFrame = frame;
        }

        if (lastFrame.identity)
          throw new Error(
            "Supported parametric slider edit unexpectedly returned identity=true.",
          );

        let maxDisplacementM: number = 0;
        for (let v: number = 0; v < bodyVertices; ++v) {
          const o: number = 3 * v;
          const dist: number = Math.hypot(
            lastFrame.positions[o]! - baseBodyPositions[o]!,
            lastFrame.positions[o + 1]! - baseBodyPositions[o + 1]!,
            lastFrame.positions[o + 2]! - baseBodyPositions[o + 2]!,
          );
          if (dist > maxDisplacementM) maxDisplacementM = dist;
        }

        let postEditGpuError: number = 0;
        const parametricReadbackStart: number = performance.now();
        parametricReader.read(
          renderer,
          (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
            const vertexCount: number = xyz.length / 3;
            for (let i: number = 0; i < vertexCount; ++i) {
              gpuPoint.fromArray(xyz, 3 * i);
              piece.getVertexPosition(i, cpuPoint);
              const error: number = gpuPoint.distanceTo(cpuPoint);
              if (error > postEditGpuError) postEditGpuError = error;
            }
          },
        );
        const readbackMs: number =
          performance.now() - parametricReadbackStart;
        drainGlErrors();

        // Restore neutral parameters and verify both CPU rest positions and
        // posed GPU coordinates match the initial pre-edit surface.
        const restoredFrame: AutoMovieHumanParametricShape.IFrame =
          driver.evaluateNeutral();
        const restoreIdentityExact: boolean = restoredFrame.identity === true;
        let restoreCpuMaxErrorM: number = 0;
        for (let v: number = 0; v < bodyVertices; ++v) {
          const o: number = 3 * v;
          const dist: number = Math.hypot(
            restoredFrame.positions[o]! - baseBodyPositions[o]!,
            restoredFrame.positions[o + 1]! - baseBodyPositions[o + 1]!,
            restoredFrame.positions[o + 2]! - baseBodyPositions[o + 2]!,
          );
          if (dist > restoreCpuMaxErrorM) restoreCpuMaxErrorM = dist;
        }
        parametricInstance.applyShape({
          positions: new Map<string, ArrayLike<number>>([
            [bodyPart.id, restoredFrame.positions],
          ]),
          normals: new Map<string, ArrayLike<number>>([
            [bodyPart.id, restoredFrame.normals],
          ]),
          ...(restoredFrame.morphDeltas === undefined
            ? {}
            : {
                morphDeltas: new Map<
                  string,
                  readonly IAutoMovieRenderShapeMorphDelta[]
                >([[bodyPart.id, restoredFrame.morphDeltas]]),
              }),
          ...(restoredFrame.restTransforms === undefined
            ? {}
            : { restTransforms: restoredFrame.restTransforms }),
          ...(restoredFrame.restFrames === undefined
            ? {}
            : { restFrames: restoredFrame.restFrames }),
        });
        parametricInstance.applyPose(activePose);
        parametricGroup.updateMatrixWorld(true);
        renderer.setRenderTarget(colorTarget);
        renderer.render(parametricScene, camera);
        drainGlErrors();

        let restoreGpuVsCpuErrorM: number = 0;
        let restoreVsInitialGpuErrorM: number = 0;
        let snapIdx: number = 0;
        const initPoint: THREE.Vector3 = new THREE.Vector3();
        parametricReader.read(
          renderer,
          (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
            const initSnapshot: Float32Array =
              initialParametricGpuSnapshot[snapIdx++]!;
            const vertexCount: number = xyz.length / 3;
            for (let i: number = 0; i < vertexCount; ++i) {
              gpuPoint.fromArray(xyz, 3 * i);
              piece.getVertexPosition(i, cpuPoint);
              const cpuErr: number = gpuPoint.distanceTo(cpuPoint);
              if (cpuErr > restoreGpuVsCpuErrorM)
                restoreGpuVsCpuErrorM = cpuErr;
              initPoint.fromArray(initSnapshot, 3 * i);
              const initErr: number = gpuPoint.distanceTo(initPoint);
              if (initErr > restoreVsInitialGpuErrorM)
                restoreVsInitialGpuErrorM = initErr;
            }
          },
        );
        drainGlErrors();

        const steadyCount: number = Math.max(1, PARAMETRIC_STEPS - 1);
        parametric = {
          calibrationMs: driver.calibrationMs,
          prepareMs: driver.prepareMs,
          neutralIdentityExact,
          evaluateAvgMs: evaluateTotalMs / PARAMETRIC_STEPS,
          evaluateMaxMs,
          applyShapeAvgMs: applyShapeSteadyTotalMs / steadyCount,
          applyShapeMaxMs: applyShapeSteadyMaxMs,
          applyShapeAllStepsMaxMs,
          cpuTotalAvgMs: cpuSteadyTotalMs / steadyCount,
          cpuTotalMaxMs: cpuSteadyMaxMs,
          cpuAllStepsMaxMs,
          gpuSubmitAvgMs: gpuSteadyTotalMs / steadyCount,
          gpuSubmitMaxMs: gpuSteadyMaxMs,
          firstStepEndToEndMs,
          steadyEndToEndAvgMs: steadyEndToEndTotalMs / steadyCount,
          steadyEndToEndMaxMs,
          allStepsEndToEndMaxMs,
          readbackMs,
          maxDisplacementM,
          postEditGpuError,
          restoreIdentityExact,
          restoreCpuMaxErrorM,
          restoreGpuVsCpuErrorM,
          restoreVsInitialGpuErrorM,
          memoryGeometriesStep1,
          memoryGeometriesStepLast: memoryGeometriesStepLastP,
          memoryTexturesStep1,
          memoryTexturesStepLast: memoryTexturesStepLastP,
        };
      } finally {
        parametricReader.dispose();
        parametricInstance.dispose();
      }
    }

    // Check lazy boxed-array getters before inventory accounting so we prove
    // the entire render, readback, standalone applyShape, and #5154 parametric
    // pipeline stays unboxed.
    const posDesc: PropertyDescriptor | undefined =
      Object.getOwnPropertyDescriptor(preparedSkin.bodyMesh, "positions");
    const normDesc: PropertyDescriptor | undefined =
      Object.getOwnPropertyDescriptor(preparedSkin.bodyMesh, "normals");
    const idxDesc: PropertyDescriptor | undefined =
      Object.getOwnPropertyDescriptor(preparedSkin.bodyMesh, "indices");
    const lazyGettersPreserved: boolean =
      posDesc?.get !== undefined &&
      normDesc?.get !== undefined &&
      idxDesc?.get !== undefined;

    const preparedMorphBytes: number = template.morphBytes ?? -1;
    const groupMorphBytes: number = Number(
      instance.model.object.userData.automovieMorphBytes ?? -1,
    );
    const inventoryMorphBytes: number = measureInventoryMorphBytes(
      preparedSkin.model,
    );

    return {
      archiveBytes,
      decodeMs,
      prepareMs,
      instantiateMs,
      pieceCount,
      bodyVertices,
      morphTargetCount,
      preparedMorphBytes,
      groupMorphBytes,
      inventoryMorphBytes,
      glErrorCount,
      litNonEmptyPixels,
      cullingExactFallbacks,
      initialReadbackMs,
      maxInitialGpuError,
      applyPoseAvgMs,
      applyPoseMaxMs,
      applyShapeCpuAvgMs,
      applyShapeCpuMaxMs: applyShapeCpuSteadyMaxMs,
      applyShapeGpuSubmitAvgMs,
      applyShapeGpuSubmitMaxMs: applyShapeGpuSteadyMaxMs,
      applyShapeFirstStepMs,
      applyShapeFrameAvgMs,
      applyShapeFrameMaxMs: applyShapeFrameSteadyMaxMs,
      applyShapeAllStepsMaxMs,
      applyShapeReadbackMs,
      maxPostApplyShapeGpuError,
      memoryGeometriesStep0,
      memoryGeometriesStepLast,
      memoryTexturesStep0,
      memoryTexturesStepLast,
      lazyGettersPreserved,
      parametric,
    };
  } finally {
    reader.dispose();
    instance.dispose();
    template.dispose();
    renderer.setRenderTarget(null);
    colorTarget.dispose();
    renderer.dispose();
  }
}

function pickSparseTargetForUpdate(
  mesh: IAutoMovieMesh,
): IAutoMovieMeshMorphTarget | undefined {
  const targets: readonly IAutoMovieMeshMorphTarget[] | undefined =
    mesh.targets;
  if (targets === undefined || targets.length === 0) return undefined;
  const preferredNames: readonly string[] = [
    "mouthSmileLeft",
    "jawOpen",
    "browInnerUp",
  ];
  for (const preferred of preferredNames) {
    const found: IAutoMovieMeshMorphTarget | undefined = targets.find(
      (target: IAutoMovieMeshMorphTarget): boolean =>
        target.name === preferred &&
        target.indices !== undefined &&
        target.indices !== null &&
        target.positions.length > 0,
    );
    if (found !== undefined) return found;
  }
  return targets.find(
    (target: IAutoMovieMeshMorphTarget): boolean =>
      target.indices !== undefined &&
      target.indices !== null &&
      target.positions.length > 0,
  );
}

function measureInventoryMorphBytes(model: IAutoMovieModel): number {
  const rest: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const subject: IAutoMovieRenderSubject = {
    scene: {
      id: "warm-archive-scene",
      name: null,
      nodes: [
        {
          id: "warm-node",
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
    digest: "warm-archive",
  };
  const measured: ReturnType<
    typeof AutoMovieCoreRenderMeasure.measureAutoMovieRenderInventory
  > = AutoMovieCoreRenderMeasure.measureAutoMovieRenderInventory({
    subject,
    mask,
  });
  if (!measured.success || measured.value === null)
    throw new Error(
      "Failed to measure render inventory for warm archive model.",
    );
  const row:
    | (typeof measured.value.owners)[number]
    | undefined = measured.value.owners.find(
    (entry: (typeof measured.value.owners)[number]): boolean =>
      entry.owner === `model:${model.id}` &&
      entry.source === `models["${model.id}"].morphs` &&
      entry.metric === "textureBytes",
  );
  return row?.cost ?? 0;
}
