import type {
  IAutoMovieLightDistribution,
  IAutoMovieLightPattern,
  IAutoMovieLightPicture,
} from "@automovie/interface";
import * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";
import { LIGHT_PATTERN_SLOTS } from "./LIGHT_PATTERN_SLOTS";
import { fillLightPattern } from "./fillLightPattern";

const FAULT: string = "light-pattern";
const LAYER_SIZE: number = LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE * 4;

/** Immutable value snapshot of the inputs last successfully written to a slot. */
interface IFilledSnapshot {
  readonly reach: number;
  readonly distribution: null | {
    readonly polar: Float64Array;
    readonly azimuth: Float64Array | null;
    readonly shares: readonly Float64Array[];
  };
  readonly picture: null | {
    readonly halfAngle: number;
    readonly columns: number;
    readonly rgb: Float64Array;
  };
}

/** What a light with a pattern holds inside its owning store. */
interface IBound {
  readonly slot: number;
  readonly release: () => void;
  filled?: IFilledSnapshot;
}

/**
 * Create an explicitly owned light-pattern slot table and GPU `DataArrayTexture`
 * for a scene or session.
 *
 * The 256x256x8 half-float texel storage is allocated lazily on the first bound
 * pattern and freed deterministically by `dispose()`. No module-level mutable
 * cache or `WeakMap` is retained.
 */
export function createLightPatternStore(): ILightPatternStore {
  const texture: THREE.DataArrayTexture = createPlaceholderTexture();
  const places: readonly THREE.Matrix4[] = Array.from(
    { length: LIGHT_PATTERN_SLOTS },
    (): THREE.Matrix4 => new THREE.Matrix4(),
  );
  const holders: (THREE.Light | null)[] = new Array<THREE.Light | null>(
    LIGHT_PATTERN_SLOTS,
  ).fill(null);
  const boundByLight: Map<THREE.Light, IBound> = new Map();

  function layer(slot: number): Uint16Array {
    if (texture.image.width !== LIGHT_PATTERN_EDGE) {
      // The storage of a texture on the GPU cannot change its size.
      texture.dispose();
      texture.image = {
        data: new Uint16Array(LAYER_SIZE * LIGHT_PATTERN_SLOTS),
        width: LIGHT_PATTERN_EDGE,
        height: LIGHT_PATTERN_EDGE,
        depth: LIGHT_PATTERN_SLOTS,
      };
    }
    texture.needsUpdate = true;
    return (texture.image.data as Uint16Array).subarray(
      slot * LAYER_SIZE,
      (slot + 1) * LAYER_SIZE,
    );
  }

  function hold(
    light: THREE.PointLight | THREE.SpotLight,
    slot: number,
  ): IBound {
    const origDispose: typeof light.dispose = light.dispose;
    const origDecay: number = light.decay;
    const bound: IBound = {
      slot,
      release: (): void => {
        if (boundByLight.get(light) !== bound) return;
        boundByLight.delete(light);
        holders[slot] = null;
        light.matrixWorld = light.matrixWorld.clone();
        light.decay = origDecay;
        light.dispose = origDispose;
      },
    };
    boundByLight.set(light, bound);
    holders[slot] = light;
    light.matrixWorld = places[slot]!.copy(light.matrixWorld);
    light.decay = origDecay + 4 * (slot + 1);
    light.dispose = (): void => {
      bound.release();
      light.dispose();
    };
    return bound;
  }

  function bind(
    light: THREE.PointLight | THREE.SpotLight,
    pattern: IAutoMovieLightPattern,
    reach: number,
  ): void {
    const { distribution, picture }: IAutoMovieLightPattern = pattern;
    let bound: IBound | undefined = boundByLight.get(light);
    clearDrawFaults(light, FAULT);
    if (distribution === undefined && picture === undefined) {
      bound?.release();
      return;
    }
    if (bound === undefined) {
      const slot: number = holders.indexOf(null);
      if (slot < 0) {
        setDrawFault(light, {
          code: FAULT,
          message: `The light "${light.name}" is drawn without its distribution and picture, because ${holders.length} other lights have one: give fewer lights a pattern at a time.`,
        });
        return;
      }
      bound = hold(light, slot);
    }
    if (bound.filled !== undefined && matchesSnapshot(bound.filled, pattern, reach))
      return;
    const target: Uint16Array = layer(bound.slot);
    fillLightPattern(target, pattern, reach);
    // Commit snapshot only after fill succeeds so a failed fill never suppresses retry,
    // and copy values so in-place mutations on caller objects trigger recomputation.
    bound.filled = captureSnapshot(pattern, reach);
  }

  function dispose(): void {
    for (const bound of [...boundByLight.values()]) bound.release();
    // Detach from ShaderLib live handles if this store was last installed.
    const uniforms: Record<string, THREE.IUniform> =
      THREE.ShaderLib.physical.uniforms;
    const maps = uniforms.automovieLightMaps?.value as
      | { 0: THREE.DataArrayTexture; length: number }
      | undefined;
    if (maps !== undefined && maps[0] === texture) {
      maps[0] = EMPTY_LIGHT_PATTERN_UNIFORMS.texture;
      const libPlaces = uniforms.automovieLightPlaces?.value as
        | ({ [index: number]: THREE.Matrix4; length: number })
        | undefined;
      if (libPlaces !== undefined)
        for (let i: number = 0; i < LIGHT_PATTERN_SLOTS; ++i)
          libPlaces[i] = EMPTY_LIGHT_PATTERN_UNIFORMS.places[i]!;
    }
    texture.dispose();
    texture.image = {
      data: new Uint16Array(4),
      width: 1,
      height: 1,
      depth: 1,
    };
  }

  return {
    texture,
    places,
    holders,
    get activeCount(): number {
      return boundByLight.size;
    },
    bind,
    dispose,
  };
}

function createPlaceholderTexture(): THREE.DataArrayTexture {
  const texture: THREE.DataArrayTexture = new THREE.DataArrayTexture(
    new Uint16Array(4),
    1,
    1,
    1,
  );
  texture.type = THREE.HalfFloatType;
  texture.format = THREE.RGBAFormat;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function captureSnapshot(
  { distribution, picture }: IAutoMovieLightPattern,
  reach: number,
): IFilledSnapshot {
  return {
    reach,
    distribution:
      distribution === undefined
        ? null
        : {
            polar: Float64Array.from(distribution.polar),
            azimuth:
              distribution.azimuth === undefined
                ? null
                : Float64Array.from(distribution.azimuth),
            shares: distribution.shares.map(
              (row: readonly number[]): Float64Array => Float64Array.from(row),
            ),
          },
    picture:
      picture === undefined
        ? null
        : {
            halfAngle: picture.halfAngle,
            columns: picture.columns,
            rgb: packPictureRgb(picture),
          },
  };
}

function packPictureRgb(picture: IAutoMovieLightPicture): Float64Array {
  const { colors }: IAutoMovieLightPicture = picture;
  const out: Float64Array = new Float64Array(colors.length * 3);
  for (let i: number = 0; i < colors.length; ++i) {
    const color = colors[i]!;
    out[3 * i] = color.r;
    out[3 * i + 1] = color.g;
    out[3 * i + 2] = color.b;
  }
  return out;
}

function matchesSnapshot(
  snapshot: IFilledSnapshot,
  { distribution, picture }: IAutoMovieLightPattern,
  reach: number,
): boolean {
  if (!Object.is(snapshot.reach, reach)) return false;
  if (!matchesDistribution(snapshot.distribution, distribution)) return false;
  return matchesPicture(snapshot.picture, picture);
}

function matchesDistribution(
  saved: IFilledSnapshot["distribution"],
  current: IAutoMovieLightDistribution | undefined,
): boolean {
  if (saved === null) return current === undefined;
  if (current === undefined) return false;
  if (!sameNumbers(saved.polar, current.polar)) return false;
  if (saved.azimuth === null) {
    if (current.azimuth !== undefined) return false;
  } else {
    if (current.azimuth === undefined || !sameNumbers(saved.azimuth, current.azimuth))
      return false;
  }
  if (saved.shares.length !== current.shares.length) return false;
  for (let i: number = 0; i < saved.shares.length; ++i)
    if (!sameNumbers(saved.shares[i]!, current.shares[i]!)) return false;
  return true;
}

function matchesPicture(
  saved: IFilledSnapshot["picture"],
  current: IAutoMovieLightPicture | undefined,
): boolean {
  if (saved === null) return current === undefined;
  if (current === undefined) return false;
  if (
    !Object.is(saved.halfAngle, current.halfAngle) ||
    !Object.is(saved.columns, current.columns) ||
    saved.rgb.length !== current.colors.length * 3
  )
    return false;
  for (let i: number = 0; i < current.colors.length; ++i) {
    const color = current.colors[i]!;
    if (
      !Object.is(saved.rgb[3 * i], color.r) ||
      !Object.is(saved.rgb[3 * i + 1], color.g) ||
      !Object.is(saved.rgb[3 * i + 2], color.b)
    )
      return false;
  }
  return true;
}

function sameNumbers(a: Float64Array, b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) return false;
  return true;
}
