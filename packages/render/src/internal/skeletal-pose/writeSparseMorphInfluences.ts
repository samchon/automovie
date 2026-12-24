import { AutoMovieFilmMorphLayoutOperations } from "@automovie/film";
import * as THREE from "three";

import { createTableTexture } from "../scene-assembly/createTableTexture";
import type { ISparseMorphUniforms } from "./ISparseMorphUniforms";
import { SPARSE_MORPH_SENTINEL_TEXTURES } from "./SPARSE_MORPH_SENTINEL_TEXTURES";
import { releaseSparseMorphInfluences } from "./releaseSparseMorphInfluences";

/**
 * Write a region's influences to where its shader reads them and say whether
 * any is not zero.
 *
 * As many as the uniforms hold stay there. More go into a texture the uniform
 * set owns, which grows to the largest region drawn with it and is uploaded
 * when a value changed. {@link releaseSparseMorphInfluences} frees it.
 */
export function writeSparseMorphInfluences(
  uniforms: ISparseMorphUniforms,
  influences: readonly number[],
  targetCount: number,
): boolean {
  const packed: Float32Array = uniforms.automovieMorphInfluences.value;
  const size: THREE.Vector2 = uniforms.automovieMorphInfluenceTableSize.value;
  let active: boolean = false;
  if (targetCount <= packed.length) {
    size.set(0, 0);
    for (let i: number = 0; i < targetCount; ++i) {
      const weight: number = influences[i] ?? 0;
      packed[i] = weight;
      if (weight !== 0) active = true;
    }
    return active;
  }
  let table: THREE.DataArrayTexture = uniforms.automovieMorphInfluenceTable.value;
  if (
    table === SPARSE_MORPH_SENTINEL_TEXTURES.posEntries ||
    table.image.data!.length < targetCount
  ) {
    releaseSparseMorphInfluences(uniforms);
    const [width, height, layers]: readonly [number, number, number] =
      AutoMovieFilmMorphLayoutOperations.size(targetCount);
    table = createTableTexture(
      new Float32Array(width * height * layers),
      [width, height, layers],
      THREE.RedFormat,
      THREE.FloatType,
    );
    uniforms.automovieMorphInfluenceTable.value = table;
  }
  size.set(table.image.width, table.image.height);
  const values: Float32Array = table.image.data as Float32Array;
  let changed: boolean = false;
  for (let i: number = 0; i < targetCount; ++i) {
    const weight: number = Math.fround(influences[i] ?? 0);
    if (values[i] !== weight) {
      values[i] = weight;
      changed = true;
    }
    if (weight !== 0) active = true;
  }
  if (changed) table.needsUpdate = true;
  return active;
}
