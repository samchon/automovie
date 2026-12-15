import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmProbeBake } from "./IFilmProbeBake";
import { bakeFilmLightProbes } from "./bakeFilmLightProbes";
import { createFilmProbeTexture } from "./createFilmProbeTexture";

/**
 * Bake the probes when their request differs from the last bake's (box,
 * spacing, layer or revision), and point the probe uniforms at the bake.
 *
 * By the contract's meaning of `revision`, a request equal to the last bake's
 * is exactly what a new bake would give, so the last bake is reused.
 */
export function prepareFilmIndirectProbes(
  stage: IFilmIndirectStage,
  renderer: IAutoMovieRenderFilmIndirectRenderer,
  scene: THREE.Scene,
  probes: IAutoMovieFilmShading.IProbes,
): void {
  const last: IFilmProbeBake["request"] | undefined = stage.probes?.request;
  if (
    last === undefined ||
    last.min.x !== probes.min.x ||
    last.min.y !== probes.min.y ||
    last.min.z !== probes.min.z ||
    last.max.x !== probes.max.x ||
    last.max.y !== probes.max.y ||
    last.max.z !== probes.max.z ||
    last.spacing !== probes.spacing ||
    last.layer !== probes.layer ||
    last.revision !== probes.revision
  ) {
    const volume: IAutoMovieIrradianceVolume =
      bakeFilmLightProbes({
        renderer,
        scene,
        probes,
      });
    const texture: THREE.DataTexture = createFilmProbeTexture(volume);
    stage.probes?.texture.dispose();
    stage.probes = {
      request: {
        min: { ...probes.min },
        max: { ...probes.max },
        spacing: probes.spacing,
        layer: probes.layer,
        revision: probes.revision,
      },
      volume,
      texture,
    };
  }
  const { volume, texture }: IFilmProbeBake = stage.probes!;
  stage.uniforms.uFilmProbes!.value = texture;
  stage.probeMin.set(volume.min.x, volume.min.y, volume.min.z);
  stage.uniforms.uFilmProbeSpacing!.value = volume.spacing;
  stage.probeCounts.set(volume.counts.x, volume.counts.y, volume.counts.z);
}
