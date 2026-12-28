import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFinding,
  IAutoMovieEffectParticle,
  IAutoMovieEffectSample,
  IAutoMovieMesh,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderEffectViewerObject } from "../../scene/viewer/IAutoMovieRenderEffectViewerObject";
import type { IAutoMovieRenderEffectViewerStats } from "../../scene/viewer/IAutoMovieRenderEffectViewerStats";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { PARTICLE_PROFILE } from "../particle-profile/PARTICLE_PROFILE";
import { findParticleProfileFault } from "../particle-profile/findParticleProfileFault";
import { prepareParticlePlacement } from "../particle-profile/prepareParticlePlacement";
import { createParticleCoverage } from "../particle-shape/createParticleCoverage";
import { createParticleMaterial } from "../particle-shape/createParticleMaterial";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { buildGeometry } from "../scene-assembly/buildGeometry";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { effectNodeName } from "../semantic-mask/effectNodeName";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";

/**
 * Build a compiled effect as fixed-capacity instances of its particle's shape.
 * Numeric particles come from the engine's absolute fixed-step sampler. The
 * film host builds one for every effect a film's drawn shot effects declare and
 * updates it at each placement of its shot. The caller removes the mesh from
 * its scene and then releases it with `dispose`.
 *
 * A corrected stream or partial sample is drawn with its findings. An absent
 * value shows nothing and carries `effect-undrawn` or `effect-unsampled`. A profile
 * that cannot be read gives way to the default one, by `particle-profile`.
 *
 * @param resolve Finds a material of the shot by its id. One that nobody
 *   supplies gives way to the neutral default with the fault `material-missing`.
 */
export function buildInstancedEffect(
  physics: Pick<IAutoMovieCompilerMotion["physics"], "effect">,
  effect: IAutoMovieCompiledEffect,
  resolve: (id: string) => THREE.Material | undefined = (): undefined => undefined,
): IAutoMovieRenderEffectViewerObject {
  const prepared: ReturnType<typeof physics.effect> = physics.effect(effect);
  const reader = prepared.value;
  const capacity: number = reader?.capacity ?? 0;
  const { shape, turn } = effect.recipe.particle;
  const stated = effect.recipe.particle.profile ?? PARTICLE_PROFILE;
  const fault: string | null = shape ? null : findParticleProfileFault(stated);
  const profile = shape
    ? null
    : fault === null
      ? stated
      : PARTICLE_PROFILE;
  const geometry: THREE.BufferGeometry = shape
    ? buildShape(shape)
    : new THREE.PlaneGeometry(1, 1);
  const opacity: THREE.InstancedBufferAttribute =
    new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
  geometry.setAttribute("automovieOpacity", opacity);
  const material: THREE.Material = createParticleMaterial(
    effect,
    profile,
    resolve,
  );
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
    geometry,
    material,
    capacity,
  );
  mesh.instanceMatrix.onUpload((): void => mesh.instanceMatrix.clearUpdateRanges());
  opacity.onUpload((): void => opacity.clearUpdateRanges());
  // Particles of a material are matter, and those of plain colour take no light.
  mesh.castShadow = effect.recipe.particle.material !== undefined;
  mesh.receiveShadow = mesh.castShadow;
  mesh.name = effectNodeName(effect.zone, effect.id);
  bindVertexDeformations(mesh, [createParticleCoverage(profile)]);
  mesh.count = 0;
  report(prepared, "prepare");
  if (fault !== null) setDrawFault(mesh, {
    code: "particle-profile",
    message: `The particles of the effect "${effect.id}" have the default profile, because their own cannot be read. ${fault}`,
  });
  mesh.frustumCulled = false;
  // The place of the particles in the order of transparent things.
  const reach: THREE.Box3 = new THREE.Box3();
  const { center: middle, radius } = geometry.boundingSphere ??
    new THREE.Sphere(new THREE.Vector3(), Math.SQRT1_2);
  const extent: number = middle.length() + radius;
  mesh.boundingSphere = new THREE.Sphere();
  mesh.userData.automovieEffect = {
    zone: effect.zone,
    kind: effect.kind,
    digest: effect.digest,
  };
  const stats: IAutoMovieRenderEffectViewerStats = {
    active: false,
    particles: 0,
    cap: reader?.maxParticles ?? 0,
    intensity: 0,
  };
  const cameraPosition: THREE.Vector3 = new THREE.Vector3();
  const particlePosition: THREE.Vector3 = new THREE.Vector3();
  const cameraQuaternion: THREE.Quaternion = new THREE.Quaternion();
  return {
    object: mesh,
    stats,
    update(camera: THREE.Camera, time: number): void {
      if (reader === null) {
        mesh.visible = false;
        return;
      }
      camera.getWorldPosition(cameraPosition);
      camera.getWorldQuaternion(cameraQuaternion);
      const result: ReturnType<typeof reader.read> = reader.read({ time });
      clearDrawFaults(mesh, "effect-unsampled");
      clearDrawFaults(mesh, "effect-sample");
      report(result, "sample");
      if (result.value === null) {
        mesh.visible = false;
        mesh.count = 0;
        delete stats.omitted;
        Object.assign(stats, { active: false, particles: 0, intensity: 0 });
        return;
      }
      const sample: IAutoMovieEffectSample = result.value;
      const particles: readonly IAutoMovieEffectParticle[] = sample.particles;
      const particleCount: number = particles.length;
      const matrixArray: Float32Array = mesh.instanceMatrix
        .array as Float32Array;
      const opacityArray: Float32Array = opacity.array as Float32Array;
      const place: ReturnType<typeof prepareParticlePlacement> =
        prepareParticlePlacement(
          { position: cameraPosition, rotation: cameraQuaternion },
          turn,
        );
      reach.makeEmpty();
      let largest: number = 0;
      for (let index: number = 0; index < particleCount; ++index) {
        const particle: IAutoMovieEffectParticle = particles[index]!;
        const at: number = index * 16;
        place(particle, matrixArray, at);
        // The length of a streak is never below its size.
        largest = Math.max(largest, AutoMovieGeometryMath.hypot(
          matrixArray[at + 4]!,
          matrixArray[at + 5]!,
          matrixArray[at + 6]!,
        ));
        reach.expandByPoint(particlePosition.copy(particle.position));
        opacityArray[index] = particle.opacity;
      }
      reach.expandByScalar(largest * extent).getBoundingSphere(mesh.boundingSphere!);
      mesh.count = particleCount;
      mesh.visible = sample.active && particleCount > 0;
      if (particleCount > 0) {
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, particleCount * 16);
        mesh.instanceMatrix.needsUpdate = true;
        opacity.clearUpdateRanges();
        opacity.addUpdateRange(0, particleCount);
        opacity.needsUpdate = true;
      }
      stats.active = sample.active;
      stats.particles = particleCount;
      stats.omitted = sample.omitted;
      stats.intensity = sample.intensity;
    },
    dispose: restoreSceneRenderModeOnce((): void =>
      reportSceneRetirement([
        (): void => geometry.dispose(),
        (): void => material.dispose(),
        (): void => void mesh.dispose(),
      ]),
    ),
  };

  function report(
    result: IAutoMovieResult<unknown, IAutoMovieCompilerFinding>,
    stage: "prepare" | "sample",
  ): void {
    const code: string = stage === "prepare"
      ? "effect-preparation"
      : "effect-sample";
    if (!result.success) {
      const absent: boolean = result.value === null;
      setDrawFault(mesh, {
        code: absent
          ? stage === "prepare"
            ? "effect-undrawn"
            : "effect-unsampled"
          : code,
        message: `Effect "${effect.id}" ${absent ? "is left out" : "is drawn as far as available"}. ${result.errors.map(({ reason }) => reason).join(" ")}`,
      });
    }
    if (result.warnings?.length) setDrawFault(mesh, {
      code,
      about: "warnings",
      category: "warning",
      message: `Effect "${effect.id}". ${result.warnings.map(({ reason }) => reason).join(" ")}`,
    });
  }
}

/** Buffers of a stated shape, with the ball that holds it. */
function buildShape(mesh: IAutoMovieMesh): THREE.BufferGeometry {
  // Only an atlas can fail to give buffers.
  const geometry: THREE.BufferGeometry = buildGeometry({
    type: "mesh",
    mesh,
  }).value!;
  geometry.computeBoundingSphere();
  return geometry;
}
