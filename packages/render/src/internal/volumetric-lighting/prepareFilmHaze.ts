import * as THREE from "three";

import type { IFilmHaze } from "./IFilmHaze";
import type { IFilmMediumPass } from "./IFilmMediumPass";
import { createHazePatch } from "./createHazePatch";

/**
 * What the surfaces drawn after a march read of it, with this march's values.
 *
 * The patches are kept for each count of media, because the shaders are
 * written for one count and an array of another length would not fit them.
 *
 * @param uniforms The record that the march was drawn with.
 */
export function prepareFilmHaze(
  pass: Pick<IFilmMediumPass, "hazes">,
  target: THREE.WebGLRenderTarget,
  media: number,
  uniforms: Record<string, THREE.IUniform>,
): IFilmHaze {
  let haze: IFilmHaze | undefined = pass.hazes.get(media);
  if (haze === undefined || haze.picture !== target.texture) {
    const cells: IFilmHaze.ICells = haze?.cells ?? {
      automovieHazeOn: { value: 0 },
      automovieHazeLight: { value: null },
      automovieHazeSize: { value: new THREE.Vector2() },
      ...Object.fromEntries(
        SHARED.map((name: string): [string, THREE.IUniform] => [
          `automovieHaze${name}`,
          { value: null },
        ]),
      ),
    };
    haze = {
      picture: target.texture,
      light: target.textures[1]!,
      cells,
      over: haze?.over ?? createHazePatch(media, false, cells),
      added: haze?.added ?? createHazePatch(media, true, cells),
    };
    pass.hazes.set(media, haze);
  }
  for (const name of SHARED)
    haze.cells[`automovieHaze${name}`]!.value = uniforms[`u${name}`]!.value;
  haze.cells.automovieHazeSize.value.set(target.width, target.height);
  return haze;
}

/** The uniforms of `writeMediumWay`. */
const SHARED: readonly string[] = [
  "ProjectionInverse",
  "CameraWorld",
  "Eye",
  "Orthographic",
  "Extinction",
  "Placed",
  "ToPlace",
];
