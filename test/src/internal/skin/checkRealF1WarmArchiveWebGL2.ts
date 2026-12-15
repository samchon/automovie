import { AutoMovieCoreRenderMeasure } from "@automovie/core";
import {
  AutoMovieHumanParametricShape,
  AutoMovieHumanPreparedSkin,
} from "@automovie/human";
import type {
  IAutoMovieExpression,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePose,
  IAutoMovieRenderSubject,
  IAutoMovieSemanticMask,
  IAutoMovieTransform,
  IAutoMovieViewPart,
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

import { AutoMovieHumanF1 } from "../../../../packages/human/src/generation/AutoMovieHumanF1";
import { AutoMovieHumanF1NativeCalibration } from "../../../../packages/human/src/generation/AutoMovieHumanF1NativeCalibration";
import { humanConicLoftPart } from "../../../../packages/human/src/internal/conic/conic-loft/humanConicLoftPart";
import type { IHumanJawRig } from "../../../../packages/human/src/internal/skin-rig/IHumanJawRig";
import type { IPreparedMeshBuffers } from "../../../../packages/human/src/internal/skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../../../../packages/human/src/internal/skin-rig/archive/readPreparedMeshBuffers";
import { deriveHumanJawRig } from "../../../../packages/human/src/internal/skin-rig/deriveHumanJawRig";
import type { IRealF1WarmArchiveWebGL2Report } from "./IRealF1WarmArchiveWebGL2Report";

const MAX_DECODE_BYTES: number = 1024 * 1024 * 1024;
const APPLY_SHAPE_STEPS: number = 10;
const PARAMETRIC_STEPS: number = 10;
const APPLY_POSE_FRAMES: number = 10;

/**
 * Decode a warm-cached real F1 prepared-skin archive in Chromium and verify
 * WebGL2 rendering, conservative `O(J + T_active)` culling bounds, GPU-vs-CPU
 * vertex readback parity (`<= 1e-6 m`), live `applyShape` parity and memory
 * invariance, VRAM inventory accounting (`<= 15 MiB`), and unboxed typed-buffer
 * preservation (#5149, #5152, #5154).
 */
export async function checkRealF1WarmArchiveWebGL2(
  archiveUrl: string,
  expectedIdentity: string,
): Promise<IRealF1WarmArchiveWebGL2Report> {
  const response: Response = await fetch(archiveUrl, { cache: "no-store" });
  if (!response.ok)
    throw new Error(
      `Failed to fetch warm F1 archive at ${archiveUrl}: HTTP ${response.status}`,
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
      "Decoded real F1 body mesh is missing unboxed Float32Array positions.",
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
    throw new Error("Decoded real F1 model is missing its body part.");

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
        throw new Error(`Empty culling sphere on F1 piece ${obj.name}`);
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
    drainGlErrors();

    // Measure warm playback frame cost across active expression + pose sweeps.
    const poseSweepStart: number = performance.now();
    for (let frame: number = 0; frame < APPLY_POSE_FRAMES; ++frame) {
      const t: number = frame / (APPLY_POSE_FRAMES - 1);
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
    }
    const applyPoseAvgMs: number =
      (performance.now() - poseSweepStart) / APPLY_POSE_FRAMES;

    // Exercise live in-place applyShape on real F1 (rest positions, preserved
    // unboxed normals for pure rigid Y shift, spine rest transform, and one
    // active sparse morph target delta) without reallocating GPU geometries
    // or textures across repeated drag steps.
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

    let applyShapeTotalMs: number = 0;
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

      const stepStart: number = performance.now();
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
      applyShapeTotalMs += performance.now() - stepStart;

      if (step === 0 || step === APPLY_SHAPE_STEPS - 1) {
        rootGroup.updateMatrixWorld(true);
        renderer.setRenderTarget(colorTarget);
        renderer.render(scene, camera);
        drainGlErrors();
        if (step === 0) {
          memoryGeometriesStep0 = renderer.info.memory.geometries;
          memoryTexturesStep0 = renderer.info.memory.textures;
        } else {
          memoryGeometriesStepLast = renderer.info.memory.geometries;
          memoryTexturesStepLast = renderer.info.memory.textures;
        }
      }
    }
    const applyShapeAvgMs: number = applyShapeTotalMs / APPLY_SHAPE_STEPS;

    rootGroup.updateMatrixWorld(true);
    let maxPostApplyShapeGpuError: number = 0;
    const measureReadbackError = (): void => {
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
      drainGlErrors();
    };
    // Verify GPU-vs-CPU parity immediately after applyShape and again after a
    // subsequent applyPose that exercises contact rebasing on the reshaped F1.
    measureReadbackError();
    instance.applyPose(activePose);
    rootGroup.updateMatrixWorld(true);
    measureReadbackError();

    // End-to-end #5154 AutoMovieHumanParametricShape.evaluate + applyShape on a
    // clean sibling instance from the same prepared template (compatible with
    // committed HEAD API, zero duplicate geometry laws, zero cold F1 construction).
    const originalAssembly: IAutoMovieHumanF1.IAssembly =
      AutoMovieHumanF1.assemble();
    const calibrationOriginals: Map<string, IAutoMovieViewPart> = new Map<
      string,
      IAutoMovieViewPart
    >();
    const registerCalibrationFamily = (
      family: IAutoMovieHumanConicLoft.IFamily,
    ): void => {
      calibrationOriginals.set(
        family.name,
        humanConicLoftPart(family, [...family.knots]),
      );
    };
    registerCalibrationFamily(originalAssembly.body.trunk);
    registerCalibrationFamily(originalAssembly.body.arm);
    registerCalibrationFamily(originalAssembly.body.leg);
    registerCalibrationFamily(originalAssembly.body.hand);
    registerCalibrationFamily(originalAssembly.body.breast);
    registerCalibrationFamily(originalAssembly.body.nose);
    for (const digit of originalAssembly.digits) {
      if (digit.knuckle) registerCalibrationFamily(digit.family);
    }
    const zeroFields: IAutoMovieHumanF1NativeLaw.IFields =
      AutoMovieHumanF1NativeCalibration.reference(
        originalAssembly,
        calibrationOriginals,
      );
    const eyeFrame: IAutoMovieHumanSegmentFrame | undefined =
      originalAssembly.frames.get("eye");
    if (eyeFrame === undefined)
      throw new Error("F1 assembly is missing eye frame for jaw rig derivation.");
    const jawRig: IHumanJawRig = deriveHumanJawRig(
      eyeFrame.origin,
      preparedSkin.mouth,
    );
    const parametricMaster: AutoMovieHumanParametricShape.IInput["master"] =
      AutoMovieHumanParametricShape.masterFromPreparedSkin(preparedSkin);

    const parametricPrepareStart: number = performance.now();
    const parametric: AutoMovieHumanParametricShape.IEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master: parametricMaster,
        native: {
          original: originalAssembly,
          zero: zeroFields,
        },
        skeleton: {
          baseFrames: originalAssembly.frames,
          jaw: jawRig,
          skeletonId: preparedSkin.skeleton.id,
        },
      });
    const parametricPrepareMs: number =
      performance.now() - parametricPrepareStart;

    // 1. Strict neutral identity: evaluating zeroFields must return identity=true
    //    and reproduce every rest coordinate bit-identically (Object.is).
    const neutralFrame: AutoMovieHumanParametricShape.IFrame =
      parametric.evaluate({ nativeFields: zeroFields });
    let parametricNeutralIdentityExact: boolean =
      neutralFrame.identity === true &&
      neutralFrame.positions.length === baseBodyPositions.length;
    if (parametricNeutralIdentityExact) {
      for (let i: number = 0; i < baseBodyPositions.length; ++i) {
        if (!Object.is(neutralFrame.positions[i], baseBodyPositions[i])) {
          parametricNeutralIdentityExact = false;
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
    const parametricScene: THREE.Scene = new THREE.Scene();
    parametricScene.add(
      new THREE.AmbientLight(0xffffff, 0.55),
      keyLight.clone(),
      parametricGroup,
    );

    let parametricEvaluateTotalMs: number = 0;
    let parametricEndToEndTotalMs: number = 0;
    let parametricMaxDisplacementM: number = 0;
    let parametricPostEditGpuError: number = 0;
    let parametricRestoreIdentityExact: boolean = false;
    let parametricRestoreMaxErrorM: number = 0;

    try {
      AutoMovieRenderSceneMotion.applyExpression(
        parametricInstance.model,
        activeExpression,
        activeVisemes,
      );
      parametricInstance.applyPose(activePose);
      parametricGroup.updateMatrixWorld(true);

      // 2. Drive 10 real supported native slider drag steps (waist breadth,
      //    upper-arm breadth, and pelvis-to-thorax torso length).
      let lastFrame: AutoMovieHumanParametricShape.IFrame = neutralFrame;
      for (let step: number = 1; step <= PARAMETRIC_STEPS; ++step) {
        const editedFields: IAutoMovieHumanF1NativeLaw.IFields = {
          ...zeroFields,
          wall: {
            ...zeroFields.wall,
            omphalionWall: {
              depth: zeroFields.wall.omphalionWall.depth,
              breadth:
                zeroFields.wall.omphalionWall.breadth * (1 + 0.012 * step),
            },
          },
          arm: {
            ...zeroFields.arm,
            upperArm: {
              depth: zeroFields.arm.upperArm.depth,
              breadth: zeroFields.arm.upperArm.breadth * (1 + 0.01 * step),
            },
          },
          lengths: {
            ...zeroFields.lengths,
            pelvisToThorax:
              zeroFields.lengths.pelvisToThorax * (1 + 0.005 * step),
          },
        };
        const evalStart: number = performance.now();
        const frame: AutoMovieHumanParametricShape.IFrame =
          parametric.evaluate({ nativeFields: editedFields });
        const evalEnd: number = performance.now();
        parametricEvaluateTotalMs += evalEnd - evalStart;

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
        parametricEndToEndTotalMs += performance.now() - evalStart;
        lastFrame = frame;
      }

      if (lastFrame.identity)
        throw new Error(
          "Real F1 supported slider edit unexpectedly returned identity=true.",
        );
      for (let v: number = 0; v < bodyVertices; ++v) {
        const o: number = 3 * v;
        const dx: number = lastFrame.positions[o]! - baseBodyPositions[o]!;
        const dy: number =
          lastFrame.positions[o + 1]! - baseBodyPositions[o + 1]!;
        const dz: number =
          lastFrame.positions[o + 2]! - baseBodyPositions[o + 2]!;
        const dist: number = Math.hypot(dx, dy, dz);
        if (dist > parametricMaxDisplacementM)
          parametricMaxDisplacementM = dist;
      }

      // Render and read back GPU vs CPU parity on the edited real F1 instance.
      parametricInstance.applyPose(activePose);
      parametricGroup.updateMatrixWorld(true);
      renderer.setRenderTarget(colorTarget);
      renderer.render(parametricScene, camera);
      drainGlErrors();
      parametricReader.read(
        renderer,
        (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
          const vertexCount: number = xyz.length / 3;
          for (let i: number = 0; i < vertexCount; ++i) {
            gpuPoint.fromArray(xyz, 3 * i);
            piece.getVertexPosition(i, cpuPoint);
            const error: number = gpuPoint.distanceTo(cpuPoint);
            if (error > parametricPostEditGpuError)
              parametricPostEditGpuError = error;
          }
        },
      );
      drainGlErrors();

      // 3. Restore to neutral zeroFields and verify exact CPU & GPU restoration.
      const restoredFrame: AutoMovieHumanParametricShape.IFrame =
        parametric.evaluate({ nativeFields: zeroFields });
      parametricRestoreIdentityExact = restoredFrame.identity === true;
      for (let v: number = 0; v < bodyVertices; ++v) {
        const o: number = 3 * v;
        const dist: number = Math.hypot(
          restoredFrame.positions[o]! - baseBodyPositions[o]!,
          restoredFrame.positions[o + 1]! - baseBodyPositions[o + 1]!,
          restoredFrame.positions[o + 2]! - baseBodyPositions[o + 2]!,
        );
        if (dist > parametricRestoreMaxErrorM)
          parametricRestoreMaxErrorM = dist;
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
      parametricReader.read(
        renderer,
        (_id: string, piece: THREE.SkinnedMesh, xyz: Float32Array): void => {
          const vertexCount: number = xyz.length / 3;
          for (let i: number = 0; i < vertexCount; ++i) {
            gpuPoint.fromArray(xyz, 3 * i);
            piece.getVertexPosition(i, cpuPoint);
            const error: number = gpuPoint.distanceTo(cpuPoint);
            if (error > parametricRestoreMaxErrorM)
              parametricRestoreMaxErrorM = error;
          }
        },
      );
      drainGlErrors();
    } finally {
      parametricReader.dispose();
      parametricInstance.dispose();
    }

    const parametricEvaluateAvgMs: number =
      parametricEvaluateTotalMs / PARAMETRIC_STEPS;
    const parametricEndToEndAvgMs: number =
      parametricEndToEndTotalMs / PARAMETRIC_STEPS;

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
      maxInitialGpuError,
      maxPostApplyShapeGpuError,
      applyPoseAvgMs,
      applyShapeAvgMs,
      memoryGeometriesStep0,
      memoryGeometriesStepLast,
      memoryTexturesStep0,
      memoryTexturesStepLast,
      lazyGettersPreserved,
      parametricPrepareMs,
      parametricNeutralIdentityExact,
      parametricEvaluateAvgMs,
      parametricEndToEndAvgMs,
      parametricMaxDisplacementM,
      parametricPostEditGpuError,
      parametricRestoreIdentityExact,
      parametricRestoreMaxErrorM,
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
      id: "real-f1-warm-scene",
      name: null,
      nodes: [
        {
          id: "f1-node",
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
    digest: "real-f1-warm",
  };
  const measured: ReturnType<
    typeof AutoMovieCoreRenderMeasure.measureAutoMovieRenderInventory
  > = AutoMovieCoreRenderMeasure.measureAutoMovieRenderInventory({
    subject,
    mask,
  });
  if (!measured.success || measured.value === null)
    throw new Error("Failed to measure render inventory for real F1 model.");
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
