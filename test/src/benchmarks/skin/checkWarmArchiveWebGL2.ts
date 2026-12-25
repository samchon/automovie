import { AutoMovieHumanPreparedSkin } from "@automovie/human";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelPart,
  IAutoMovieRigJoint,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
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

import { countLitPixels } from "../../internal/skin/countLitPixels";
import { farthestOnGpu } from "../../internal/skin/farthestOnGpu";
import type { IWarmArchiveWebGL2Report } from "./IWarmArchiveWebGL2Report";
import { bendRig } from "./bendRig";

/** The most that an archive may decode to: a gibibyte, more than any prepared skin takes. */
const MAX_DECODE_BYTES: number = 1024 * 1024 * 1024;

/**
 * Measure the live updates of any prepared skin archive in WebGL2, and check
 * what it draws.
 *
 * The expression and the pose come from the archive itself: the targets that
 * move the most vertices, and the joints that nothing else binds.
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
    AutoMovieHumanPreparedSkin.decode(
      bytes,
      expectedIdentity,
      MAX_DECODE_BYTES,
    );
  const decodeMs: number = performance.now() - decodeStart;

  // Reading a mesh's numbers boxes them for good, so they come from a second
  // copy and the drawn one can prove that it never needed them.
  const copy: IAutoMovieMesh = AutoMovieHumanPreparedSkin.decode(
    bytes,
    expectedIdentity,
    MAX_DECODE_BYTES,
  ).bodyMesh;
  const baseBodyPositions: Float32Array = Float32Array.from(copy.positions);
  const bodyVertices: number = baseBodyPositions.length / 3;
  const targets: readonly IAutoMovieMeshMorphTarget[] =
    preparedSkin.bodyMesh.targets ?? [];
  const morphTargetCount: number = targets.length;
  // A target that a pose drives has no channel to weigh it.
  const weighted: readonly IAutoMovieMeshMorphTarget[] = targets
    .filter(({ weight }): boolean => weight === undefined)
    .sort((a, b): number => b.positions.length - a.positions.length)
    .slice(0, WEIGHTED);
  const weigh = (share: number): ReadonlyMap<string, number> =>
    new Map(weighted.map(({ name }) => [name, share]));
  const rig: IAutoMovieSkinRig | undefined = preparedSkin.model.rig;
  if (rig === undefined)
    throw new Error("Decoded warm skin model is missing its rig.");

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
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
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

    const activePose: IAutoMovieRigPose = bendRig(rig.rig, HELD);

    AutoMovieRenderSceneMotion.applyWeights(instance.model.object, weigh(HELD));
    const [fault] = instance.applyPose(activePose);
    if (fault !== undefined)
      throw new Error(
        `The warm skin does not take the measured pose: ${JSON.stringify(fault)}`,
      );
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
    const diagonal: number = framingBox.getSize(new THREE.Vector3()).length();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      35,
      1,
      diagonal / 100,
      diagonal * 10,
    );
    // The spheres around the pieces are larger than the body, which fills the picture from here.
    camera.position.set(centre.x, centre.y, centre.z + diagonal * 1.4);
    camera.lookAt(centre);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();

    renderer.setRenderTarget(colorTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
    drainGlErrors();

    const litNonEmptyPixels: number = countLitPixels(renderer, colorTarget);

    const initialReadbackStart: number = performance.now();
    const { pieces: pieceCount, metres: maxInitialGpuError } = farthestOnGpu(
      renderer,
      reader,
    );
    const initialReadbackMs: number = performance.now() - initialReadbackStart;
    drainGlErrors();

    // Measure warm playback frame cost across active expression + pose sweeps.
    let applyPoseTotalMs: number = 0;
    let applyPoseMaxMs: number = 0;
    for (let frame: number = 0; frame < APPLY_POSE_FRAMES; ++frame) {
      // From half of the held share to one and a half of it.
      const share: number = HELD * (0.5 + frame / (APPLY_POSE_FRAMES - 1));
      const weights: ReadonlyMap<string, number> = weigh(share);
      const pose: IAutoMovieRigPose = bendRig(rig.rig, share);
      const frameStart: number = performance.now();
      AutoMovieRenderSceneMotion.applyWeights(instance.model.object, weights);
      instance.applyPose(pose);
      const elapsed: number = performance.now() - frameStart;
      applyPoseTotalMs += elapsed;
      if (elapsed > applyPoseMaxMs) applyPoseMaxMs = elapsed;
    }
    const applyPoseAvgMs: number = applyPoseTotalMs / APPLY_POSE_FRAMES;

    // Standalone live applyShape drag: every step consumes the updated shape
    // via applyPose + updateMatrixWorld + renderer.render, with separate CPU,
    // GPU submission, and out-of-loop readback boundaries.
    const posScratch: Float32Array = new Float32Array(baseBodyPositions.length);
    const baseBodyNormals: Float32Array | undefined = copy.normals
      ? Float32Array.from(copy.normals)
      : undefined;
    const sampleTarget: IAutoMovieMeshMorphTarget | undefined = weighted.find(
      ({ indices }): boolean => indices !== undefined && indices !== null,
    );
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
      const yShift: number = RAISED * (step + 1);
      for (let i: number = 0; i < baseBodyPositions.length; i += 3) {
        posScratch[i] = baseBodyPositions[i]!;
        posScratch[i + 1] = baseBodyPositions[i + 1]! + yShift;
        posScratch[i + 2] = baseBodyPositions[i + 2]!;
      }

      let morphDeltas:
        | ReadonlyMap<string, readonly IAutoMovieRenderShapeMorphDelta[]>
        | undefined;
      if (sampleTarget !== undefined && targetPosScratch !== null) {
        const scale: number = 1 + GROWN * (step + 1);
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

      const raisedRig: IAutoMovieSkinRig = raiseFirstJoint(rig, yShift);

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
        rig: raisedRig,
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

    const standaloneReadbackStart: number = performance.now();
    const { metres: maxPostApplyShapeGpuError } = farthestOnGpu(
      renderer,
      reader,
    );
    const applyShapeReadbackMs: number =
      performance.now() - standaloneReadbackStart;
    drainGlErrors();

    // Check lazy boxed-array getters before inventory accounting so we prove
    // the entire render, readback and standalone applyShape pipeline stays
    // unboxed.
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

    const device: WEBGL_debug_renderer_info | null = gl.getExtension(
      "WEBGL_debug_renderer_info",
    );

    return {
      device: String(
        gl.getParameter(device?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      ),
      archiveBytes,
      decodeMs,
      prepareMs,
      instantiateMs,
      pieceCount,
      bodyVertices,
      morphTargetCount,
      weightedTargets: weighted.map(({ name }): string => name),
      preparedMorphBytes,
      groupMorphBytes,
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

/** Steps of the shape. The first one makes the buffers that the others rewrite. */
const APPLY_SHAPE_STEPS: number = 10;

/** Frames that move the pose and the weights. */
const APPLY_POSE_FRAMES: number = 10;

/** Number of the targets that are weighed at once, as an expression weighs several. */
const WEIGHTED: number = 4;

/** Share of its way at which every weight and every joint is held, so that all of them count. */
const HELD: number = 0.4;

/**
 * What each step of the shape adds: metres of height and a share of a target.
 * Both are small as those of a slider, and change every number that is written.
 */
const RAISED: number = 0.0015;
const GROWN: number = 0.02;

/** The same rig with the child of its first joint higher on its parent by metres. */
function raiseFirstJoint(
  skin: IAutoMovieSkinRig,
  metres: number,
): IAutoMovieSkinRig {
  return {
    ...skin,
    rig: {
      ...skin.rig,
      joints: skin.rig.joints?.map((joint, index): IAutoMovieRigJoint =>
        index === 0
          ? {
              ...joint,
              frame: {
                ...joint.frame,
                position: {
                  ...joint.frame.position,
                  y: joint.frame.position.y + metres,
                },
              },
            }
          : joint,
      ),
    },
  };
}
