import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import {
  AutoMovieFilmParticleProfile,
  AutoMovieFilmRenderNode,
} from "@automovie/film";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieEffectParticle,
  IAutoMovieEffectSample,
  IAutoMovieMesh,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderEffectViewerObject } from "../../scene/viewer/IAutoMovieRenderEffectViewerObject";
import type { IAutoMovieRenderEffectViewerStats } from "../../scene/viewer/IAutoMovieRenderEffectViewerStats";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { createParticleCoverage } from "../particle-shape/createParticleCoverage";
import { createParticleMaterial } from "../particle-shape/createParticleMaterial";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { buildGeometry } from "../scene-assembly/buildGeometry";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";

/**
 * Build a compiled effect as fixed-capacity instances of its particle's shape.
 * Numeric particles come from the engine's absolute fixed-step sampler. The
 * film host builds one for every effect a film's `shotEffects` declares and
 * updates it at each placement of its shot. The caller removes the mesh from
 * its scene and then releases it with `dispose`.
 *
 * An effect that cannot be prepared, or not sampled at a second, shows nothing,
 * and its mesh carries the fault `effect-undrawn` or `effect-unsampled`. A profile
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
  // The number of an effect that was not prepared may be the wrong one.
  const capacity: number = reader === null
    ? 0
    : effect.recipe.budget.maxParticles;
  const { shape, turn } = effect.recipe.particle;
  const stated = effect.recipe.particle.profile ??
    AutoMovieFilmParticleProfile.DEFAULT;
  const fault: string | null = shape
    ? null
    : AutoMovieFilmParticleProfile.fault(stated);
  const profile = shape
    ? null
    : fault === null
      ? stated
      : AutoMovieFilmParticleProfile.DEFAULT;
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
  // Particles of a material are matter, and those of plain colour take no light.
  mesh.castShadow = mesh.receiveShadow =
    effect.recipe.particle.material !== undefined;
  mesh.name =
    AutoMovieFilmRenderNode.autoMovieEffectNodeName(effect.zone, effect.id);
  bindVertexDeformations(mesh, [createParticleCoverage(profile)]);
  mesh.count = 0;
  if (!prepared.success) setDrawFault(mesh, {
    code: "effect-undrawn",
    message: `The effect "${effect.id}" is left out, because it could not be prepared: ${prepared.errors.map(({ reason }): string => reason).join(" ")}`,
  });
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
    cap: capacity,
    intensity: 0,
  };
  const center: THREE.Vector3 = new THREE.Vector3(
    (effect.bounds.min.x + effect.bounds.max.x) / 2,
    (effect.bounds.min.y + effect.bounds.max.y) / 2,
    (effect.bounds.min.z + effect.bounds.max.z) / 2,
  );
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
      const result: ReturnType<typeof reader.read> = reader.read({
        time,
        cameraDistance: cameraPosition.distanceTo(center),
      });
      clearDrawFaults(mesh, "effect-unsampled");
      if (!result.success) {
        setDrawFault(mesh, {
          code: "effect-unsampled",
          message: `The effect "${effect.id}" is left out, because it could not be sampled: ${result.errors.map(({ reason }): string => reason).join(" ")}`,
        });
        mesh.visible = false;
        Object.assign(stats, { active: false, particles: 0, intensity: 0 });
        return;
      }
      const sample: IAutoMovieEffectSample = result.value;
      const particles: readonly IAutoMovieEffectParticle[] = sample.particles;
      const particleCount: number = particles.length;
      const matrixArray: Float32Array = mesh.instanceMatrix
        .array as Float32Array;
      const opacityArray: Float32Array = opacity.array as Float32Array;
      const place: ReturnType<typeof AutoMovieFilmParticleProfile.preparePlacement> =
        AutoMovieFilmParticleProfile.preparePlacement(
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
        largest = Math.max(largest, Math.hypot(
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
      mesh.instanceMatrix.needsUpdate = true;
      opacity.needsUpdate = true;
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
}

/** Buffers of a stated shape, with the ball that holds it. */
function buildShape(mesh: IAutoMovieMesh): THREE.BufferGeometry {
  // Only an atlas can fail to give buffers.
  const geometry: THREE.BufferGeometry = buildGeometry({ type: "mesh", mesh }).value!;
  geometry.computeBoundingSphere();
  return geometry;
}
