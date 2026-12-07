import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieIrradianceVolume,
} from "@automovie/interface";
import * as THREE from "three";

/**
 * Store a baked probe grid as a nearest-filtered RGBA float texture of nine
 * texels per probe row: texel `k` of row `p` holds probe `p`'s `k`-th RGB
 * spherical-harmonic coefficient, and the first texel's alpha is 1 for a valid
 * probe, every other alpha 0.
 */
export function createFilmProbeTexture(
  volume: IAutoMovieIrradianceVolume,
): THREE.DataTexture {
  const data: Float32Array = new Float32Array(9 * volume.probes.length * 4);
  volume.probes.forEach(
    (probe: IAutoMovieIrradianceProbe, row: number): void => {
      for (let k: number = 0; k < 9; ++k)
        data.set(
          [
            probe.coefficients[3 * k]!,
            probe.coefficients[3 * k + 1]!,
            probe.coefficients[3 * k + 2]!,
            k === 0 && probe.valid ? 1 : 0,
          ],
          4 * (9 * row + k),
        );
    },
  );
  const texture: THREE.DataTexture = new THREE.DataTexture(
    data,
    9,
    volume.probes.length,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
