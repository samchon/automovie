import { AutoMovieFilmLook } from "@automovie/film";
import type { IAutoMovieFilmLook } from "@automovie/interface";
import * as THREE from "three";

import type { IFilmLookTextures } from "./IFilmLookTextures";

/**
 * Put a look's tables into textures of 32-bit floats, which hold values below 0
 * and above 1. The shader reads single texels and interpolates them itself, so
 * no device needs to filter such textures.
 *
 * @throws When the look has a fault, naming it.
 */
export function createFilmLookTextures(
  look: IAutoMovieFilmLook,
): IFilmLookTextures {
  const fault: string | null = AutoMovieFilmLook.findFault(look);
  if (fault !== null) throw new Error(fault);
  const { curves, lattice }: IAutoMovieFilmLook = look;
  return {
    look,
    curves:
      curves === undefined
        ? null
        : prepare(
            new THREE.DataTexture(
              texels(curves.values, ROW * Math.ceil(curves.size / ROW)),
              ROW,
              Math.ceil(curves.size / ROW),
            ),
          ),
    lattice:
      lattice === undefined
        ? null
        : prepare(
            new THREE.Data3DTexture(
              texels(lattice.values, lattice.size * lattice.size * lattice.size),
              lattice.size,
              lattice.size,
              lattice.size,
            ),
          ),
  };
}

/** Texels in one row of the channels' own table, a width every device takes. */
const ROW: number = 1024;

function texels(
  values: readonly number[],
  count: number,
): Float32Array<ArrayBuffer> {
  const out: Float32Array<ArrayBuffer> = new Float32Array(4 * count);
  for (
    let from: number = 0, to: number = 0;
    from < values.length;
    from += 3, to += 4
  ) {
    out[to] = values[from]!;
    out[to + 1] = values[from + 1]!;
    out[to + 2] = values[from + 2]!;
  }
  return out;
}

function prepare<T extends THREE.DataTexture | THREE.Data3DTexture>(
  texture: T,
): T {
  texture.format = THREE.RGBAFormat;
  texture.type = THREE.FloatType;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
