import type {
  IAutoMovieFilmShading,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderFilmShading } from "../../scene/AutoMovieRenderFilmShading";
import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/IAutoMovieRenderFilmIndirectRenderer";
import { createFilmProbeTexture } from "./createFilmProbeTexture";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmProbeBake } from "./IFilmProbeBake";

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
  const key: string = JSON.stringify([
    probes.min,
    probes.max,
    probes.spacing,
    probes.layer,
    probes.revision,
  ]);
  if (stage.probes?.key !== key) {
    const volume: IAutoMovieIrradianceVolume =
      AutoMovieRenderFilmShading.bakeProbes({
        renderer,
        scene,
        probes,
      });
    const texture: THREE.DataTexture = createFilmProbeTexture(volume);
    stage.probes?.texture.dispose();
    stage.probes = { key, volume, texture };
  }
  const { volume, texture }: IFilmProbeBake = stage.probes!;
  stage.uniforms.uFilmProbes!.value = texture;
  stage.probeMin.set(volume.min.x, volume.min.y, volume.min.z);
  stage.uniforms.uFilmProbeSpacing!.value = volume.spacing;
  stage.probeCounts.set(volume.counts.x, volume.counts.y, volume.counts.z);
}
