import {
  AutoMovieGeometryFilmPassOperations,
  AutoMovieGeometryFilmShading,
} from "@automovie/geometry";
import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieIrradianceVolume,
  IAutoMovieProjectIrradianceProbe,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { keepShadows } from "../environment-lighting/keepShadows";
import { withoutShadowMaps } from "../environment-lighting/withoutShadowMaps";
import { withSceneLightPatterns } from "../light-kinds/withSceneLightPatterns";
import { withScopedVisibility } from "../visibility/withScopedVisibility";
import { FACES } from "./FACES";
import type { IBakeFilmProbesImplementationPrior } from "./IBakeFilmProbesImplementationPrior";
import type { IBakeFilmProbesImplementationProps } from "./IBakeFilmProbesImplementationProps";
import type { IFace } from "./IFace";
import type { IProbeSurface } from "./IProbeSurface";
import { collectProbeSurfaces } from "./collectProbeSurfaces";
import { createFilmPassTarget } from "./createFilmPassTarget";
import { fitProbeGrid } from "./fitProbeGrid";
import { measureProbeRange } from "./measureProbeRange";
import { withFrozenSceneMatrices } from "./withFrozenSceneMatrices";

/**
 * Bake a film's irradiance probes: for each grid point of `probes`, draw the
 * static `layer` into six 32-texel cube faces and project them with
 * `projectIrradianceProbe`.
 *
 * Each face is a 90° perspective camera at the probe whose layer mask is
 * `layer` alone, so only the static set and the lights on that layer draw,
 * with their shadows, emission and the scene's image lighting on surfaces.
 * Each probe sees from the nearest to the farthest surface around it, at any
 * size of scene. The six faces render side by side into one 192 × 32 float
 * target, cleared to black with the scene's background off, so texels that
 * see no geometry
 * add nothing and the sky, which image lighting already brings to every
 * material, is not counted twice. A second render of the same faces with a
 * double-sided material that writes one on back faces marks the texels that
 * look into a solid. Both are read back and handed to the projection, which
 * marks the probe invalid when more than half of its directions meet back
 * faces. The first face draws the shadow maps for all, except those of a sun
 * without bounds, which are fitted to each lit face. The back faces need none.
 *
 * The renderer's target, clear colour and alpha, clear policy, tone curve and
 * exposure, and the scene's background and override material are restored
 * before it returns or throws. Nothing earlier than this call is read, so a
 * bake depends only on the scene as it stands: one bounce.
 *
 * A renderer that stores fewer texture rows than there are probes gets a wider
 * spacing, and the scene carries the fault `probes-coarser`.
 *
 * @throws When the renderer cannot clear or read back a target.
 */
export function bakeFilmLightProbes(
  props: IBakeFilmProbesImplementationProps,
): IAutoMovieIrradianceVolume {
  const { renderer, scene, probes }: typeof props = props;
  if (
    renderer.readRenderTargetPixels === undefined ||
    renderer.clear === undefined ||
    renderer.setClearColor === undefined ||
    renderer.getClearColor === undefined ||
    renderer.getClearAlpha === undefined
  )
    throw new Error(
      "Film shading probes need a renderer that can clear and read back targets",
    );
  const grid: ReturnType<
    typeof AutoMovieGeometryFilmShading.autoMovieIrradianceGrid
  > = fitProbeGrid(probes, renderer.capabilities?.maxTextureSize);
  clearDrawFaults(scene, "probes-coarser");
  if (grid.spacing !== probes.spacing) setDrawFault(scene, {
    code: "probes-coarser",
    message: `The bounced light is measured every ${grid.spacing.toFixed(3)} m instead of ${probes.spacing} m, because this renderer stores at most ${renderer.capabilities?.maxTextureSize} probes.`,
    category: "warning",
  });
  const [strip] = AutoMovieGeometryFilmPassOperations.planFilmProbeTargets(
    grid.positions.length,
  );
  const side: number = strip.height;
  const probeCount: number = grid.positions.length;
  const maxTextureSize: number = renderer.capabilities?.maxTextureSize ?? 4096;
  const batchSize: number = Math.max(
    1,
    Math.min(probeCount, Math.floor(maxTextureSize / side)),
  );
  const target: THREE.WebGLRenderTarget = createFilmPassTarget(
    { ...strip, width: 6 * side, height: batchSize * side },
    THREE.NearestFilter,
  );
  const backFaces: THREE.ShaderMaterial = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader:
      "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
    fragmentShader:
      "void main() { gl_FragColor = vec4( gl_FrontFacing ? 0.0 : 1.0 ); }",
  });
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1);
  camera.layers.set(probes.layer);
  const prior: IBakeFilmProbesImplementationPrior = {
    target: renderer.getRenderTarget(),
    clearColor: renderer.getClearColor(new THREE.Color()),
    clearAlpha: renderer.getClearAlpha(),
    autoClear: renderer.autoClear,
    toneMapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure,
    background: scene.background,
    override: scene.overrideMaterial,
  };
  const radiance: Float32Array = new Float32Array(
    6 * side * batchSize * side * 4,
  );
  const back: Float32Array = new Float32Array(6 * side * batchSize * side * 4);
  const probesBaked: IAutoMovieIrradianceProbe[] = [];
  const kept: (() => void)[] = [];
  try {
    scene.background = null;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setClearColor(0x000000, 0);
    const batchNear: Float64Array = new Float64Array(batchSize);
    const batchFar: Float64Array = new Float64Array(batchSize);
    function drawBatch(
      batchStart: number,
      count: number,
      override: THREE.Material | null,
      into: Float32Array,
      recordFrames: boolean,
    ): IAutoMovieVector3[][] | undefined {
      const batchHeight: number = count * side;
      scene.overrideMaterial = override;
      target.viewport.set(0, 0, 6 * side, batchHeight);
      renderer.setRenderTarget(target);
      renderer.clear!();
      renderer.autoClear = false;
      const frames: IAutoMovieVector3[][] | undefined = recordFrames
        ? []
        : undefined;
      for (let k: number = 0; k < count; ++k) {
        const position: readonly [number, number, number] =
          grid.positions[batchStart + k]!;
        camera.position.set(position[0], position[1], position[2]);
        camera.near = batchNear[k]!;
        camera.far = batchFar[k]!;
        camera.updateProjectionMatrix();
        const recordThis: boolean = frames !== undefined && k === 0;
        const rowY: number = k * side;
        for (let index: number = 0; index < FACES.length; ++index) {
          const face: IFace = FACES[index]!;
          camera.up.set(face.up[0], face.up[1], face.up[2]);
          camera.lookAt(
            camera.position.x + face.forward[0],
            camera.position.y + face.forward[1],
            camera.position.z + face.forward[2],
          );
          camera.updateMatrixWorld(true);
          if (recordThis) {
            const m: readonly number[] = camera.matrixWorld.elements;
            frames!.push([
              { x: face.forward[0], y: face.forward[1], z: face.forward[2] },
              { x: m[0]!, y: m[1]!, z: m[2]! },
              { x: m[4]!, y: m[5]!, z: m[6]! },
            ]);
          }
          target.viewport.set(index * side, rowY, side, side);
          renderer.setRenderTarget(target);
          if (override === backFaces)
            withoutShadowMaps(renderer, (): void => renderer.render(scene, camera));
          else {
            renderer.render(scene, camera);
            if (kept.length === 0) kept.push(keepShadows(scene));
          }
        }
      }
      renderer.readRenderTargetPixels!(
        target,
        0,
        0,
        6 * side,
        batchHeight,
        into,
      );
      return frames;
    }
    const faceRadiances: Float32Array[] = [];
    const faceFlags: Uint8Array[] = [];
    for (let index: number = 0; index < 6; ++index) {
      faceRadiances.push(new Float32Array(side * side * 4));
      faceFlags.push(new Uint8Array(side * side));
    }
    const faceRowFloats: number = side * 4;
    const stripRowFloats: number = 6 * faceRowFloats;
    const probeFloats: number = side * stripRowFloats;
    let cachedFaces: IAutoMovieProjectIrradianceProbe.IFace[] | undefined;
    withSceneLightPatterns(scene, (): void => {
      // Restore one deterministic tier for any population batch hidden by a
      // prior view frustum cull so probes capture off-camera bounce light,
      // then restore exact prior visibility when the probe bake ends (#8762).
      const probeOverrides: {
        readonly object: THREE.Object3D;
        readonly visible: boolean;
        readonly frustumCulled?: boolean;
      }[] = [];
      const populationBatches: Map<string, THREE.Object3D[]> = new Map();
      scene.traverse((object: THREE.Object3D): void => {
        if (
          object.userData.automovieSlots === undefined ||
          object.userData.automoviePrototype === undefined
        )
          return;
        const parts: string[] = object.name.split(":");
        const batchKey: string =
          parts.length >= 4
            ? `${parts[0]}:${parts[1]}:${parts[2]}:${parts.slice(4).join(":")}`
            : object.name;
        const list = populationBatches.get(batchKey);
        if (list !== undefined) list.push(object);
        else populationBatches.set(batchKey, [object]);
      });
      for (const tiers of populationBatches.values()) {
        if (tiers.some((tier): boolean => tier.visible)) continue;
        const first = tiers[0];
        if (first !== undefined)
          probeOverrides.push({
            object: first,
            visible: true,
            frustumCulled: false,
          });
      }
      withScopedVisibility(probeOverrides, (): void => {
        withFrozenSceneMatrices(scene, (): void => {
          const surfaces: readonly IProbeSurface[] = collectProbeSurfaces(
            scene,
            camera.layers,
          );
          for (
            let batchStart: number = 0;
            batchStart < probeCount;
            batchStart += batchSize
          ) {
            const count: number = Math.min(batchSize, probeCount - batchStart);
            for (let k: number = 0; k < count; ++k) {
              const position: readonly [number, number, number] =
                grid.positions[batchStart + k]!;
              camera.position.set(position[0], position[1], position[2]);
              const range: ReturnType<typeof measureProbeRange> = measureProbeRange(
                surfaces,
                camera.position,
              );
              batchNear[k] = range.near;
            batchFar[k] = range.far;
          }
          const frames: IAutoMovieVector3[][] | undefined = drawBatch(
            batchStart,
            count,
            prior.override,
            radiance,
            cachedFaces === undefined,
          );
          drawBatch(batchStart, count, backFaces, back, false);
          if (cachedFaces === undefined) {
            cachedFaces = frames!.map(
              (
                [forward, right, up]: IAutoMovieVector3[],
                index: number,
              ): IAutoMovieProjectIrradianceProbe.IFace => ({
                forward: forward!,
                right: right!,
                up: up!,
                radiance: faceRadiances[index]!,
                backFaces: faceFlags[index]!,
              }),
            );
          }
          for (let k: number = 0; k < count; ++k) {
            const probeOffset: number = k * probeFloats;
            for (let index: number = 0; index < 6; ++index) {
              const own: Float32Array = faceRadiances[index]!;
              const flags: Uint8Array = faceFlags[index]!;
              const faceOffsetFloats: number = index * faceRowFloats;
              for (let j: number = 0; j < side; ++j) {
                const stripRowStart: number =
                  probeOffset + j * stripRowFloats + faceOffsetFloats;
                const dstRowStart: number = j * faceRowFloats;
                own.set(
                  radiance.subarray(stripRowStart, stripRowStart + faceRowFloats),
                  dstRowStart,
                );
                const flagRowStart: number = j * side;
                for (let i: number = 0; i < side; ++i)
                  flags[flagRowStart + i] =
                    back[stripRowStart + i * 4]! > 0.5 ? 1 : 0;
              }
            }
            probesBaked.push(
              AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
                size: side,
                faces: cachedFaces,
              }),
            );
          }
        }
      });
      });
    });
  } finally {
    for (const release of kept) release();
    scene.background = prior.background;
    scene.overrideMaterial = prior.override;
    renderer.setRenderTarget(prior.target);
    renderer.setClearColor(prior.clearColor, prior.clearAlpha);
    renderer.autoClear = prior.autoClear;
    renderer.toneMapping = prior.toneMapping;
    renderer.toneMappingExposure = prior.exposure;
    target.dispose();
    backFaces.dispose();
  }
  return {
    min: grid.min,
    spacing: grid.spacing,
    counts: grid.counts,
    probes: probesBaked,
  };
}
