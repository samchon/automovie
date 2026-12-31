import type {
  IAutoMovieColor,
  IAutoMovieLightDistribution,
  IAutoMovieLightPattern,
  IAutoMovieLightPicture,
} from "@automovie/interface";
import * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternOwner } from "./ILightPatternOwner";
import type { ILightPatternSpec } from "./ILightPatternSpec";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";
import { LIGHT_PATTERN_OWNER_KEY } from "./LIGHT_PATTERN_OWNER_KEY";
import { LIGHT_PATTERN_RETIRED_KEY } from "./LIGHT_PATTERN_RETIRED_KEY";
import { LIGHT_PATTERN_SLOTS } from "./LIGHT_PATTERN_SLOTS";
import { describeDistributionGap } from "./describeDistributionGap";
import { fillLightPattern } from "./fillLightPattern";
import { readLightPatternOwner } from "./readLightPatternOwner";
import { readLightPatternSpec } from "./readLightPatternSpec";

const FAULT: string = "light-pattern";
const LAYER_SIZE: number = LIGHT_PATTERN_EDGE * LIGHT_PATTERN_EDGE * 4;

/**
 * Create an explicitly owned light-pattern slot table and GPU `DataArrayTexture`
 * for a scene or session.
 *
 * The 256x256x8 half-float texel storage is allocated lazily on the first
 * successful bind and freed deterministically by `dispose()`. Pattern fills
 * stage into an off-layer buffer before acquiring a slot or publishing texels,
 * and cross-store transfers release the prior owner via a non-enumerable symbol
 * before re-encoding `decay` and `dispose`.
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
  let staging: Uint16Array | null = null;
  let stagingBusy: boolean = false;
  let promoting: boolean = false;

  function ensureStorage(): void {
    if (texture.image.width !== LIGHT_PATTERN_EDGE) {
      if (!promoting) {
        promoting = true;
        try {
          // The storage of a texture on the GPU cannot change its size.
          texture.dispose();
        } finally {
          promoting = false;
        }
      }
      if (texture.image.width !== LIGHT_PATTERN_EDGE) {
        texture.image = {
          data: new Uint16Array(LAYER_SIZE * LIGHT_PATTERN_SLOTS),
          width: LIGHT_PATTERN_EDGE,
          height: LIGHT_PATTERN_EDGE,
          depth: LIGHT_PATTERN_SLOTS,
        };
        texture.clearLayerUpdates();
      }
    }
    delete (
      texture as THREE.DataArrayTexture & { [LIGHT_PATTERN_RETIRED_KEY]?: boolean }
    )[LIGHT_PATTERN_RETIRED_KEY];
  }

  function layer(slot: number): Uint16Array {
    texture.addLayerUpdate(slot);
    texture.needsUpdate = true;
    return (texture.image.data as Uint16Array).subarray(
      slot * LAYER_SIZE,
      (slot + 1) * LAYER_SIZE,
    );
  }

  function restoreUnownedDecay(
    light: THREE.PointLight | THREE.SpotLight,
  ): void {
    const spec: ILightPatternSpec | undefined = readLightPatternSpec(light);
    if (spec !== undefined) light.decay = spec.baseDecay;
  }

  function releaseForeignOrClone(
    light: THREE.PointLight | THREE.SpotLight,
  ): void {
    const owner: ILightPatternOwner | undefined = readLightPatternOwner(light);
    if (owner !== undefined) owner.release();
    else restoreUnownedDecay(light);
  }

  function hold(
    light: THREE.PointLight | THREE.SpotLight,
    slot: number,
  ): IBound {
    const origDispose: typeof light.dispose = light.dispose;
    const origDecay: number = light.decay;
    const ownerHandle: ILightPatternOwner = {
      baseDecay: origDecay,
      release: (): void => {
        bound.release();
      },
    };
    const bound: IBound = {
      slot,
      release: (): void => {
        if (boundByLight.get(light) !== bound) return;
        boundByLight.delete(light);
        holders[slot] = null;
        const host: { [LIGHT_PATTERN_OWNER_KEY]?: ILightPatternOwner } =
          light as (THREE.PointLight | THREE.SpotLight) & {
            [LIGHT_PATTERN_OWNER_KEY]?: ILightPatternOwner;
          };
        if (host[LIGHT_PATTERN_OWNER_KEY] === ownerHandle)
          delete host[LIGHT_PATTERN_OWNER_KEY];
        light.matrixWorld = light.matrixWorld.clone();
        light.decay = origDecay;
        light.dispose = origDispose;
      },
    };
    boundByLight.set(light, bound);
    holders[slot] = light;
    Object.defineProperty(light, LIGHT_PATTERN_OWNER_KEY, {
      value: ownerHandle,
      configurable: true,
      writable: true,
      enumerable: false,
    });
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
      if (bound !== undefined) bound.release();
      else releaseForeignOrClone(light);
      return;
    }
    const previous: IFilledSnapshot["distribution"] =
      bound?.filled?.distribution ?? null;
    const gap: string | undefined =
      distribution === undefined
        ? undefined
        : previous !== null && previous.shares === distribution.shares &&
            previous.polar.length === distribution.polar.length &&
            (previous.azimuth?.length ?? 1) === (distribution.azimuth?.length ?? 1)
          ? previous.gap
          : describeDistributionGap(distribution);
    if (gap !== undefined)
      setDrawFault(light, {
        code: FAULT,
        about: "distribution",
        message: `The light "${light.name}" ${gap}.`,
      });
    if (
      bound !== undefined &&
      bound.filled !== undefined &&
      matchesSnapshot(bound.filled, pattern, reach)
    )
      return;
    if (bound === undefined && holders.indexOf(null) < 0) {
      releaseForeignOrClone(light);
      setDrawFault(light, {
        code: FAULT,
        message: `The light "${light.name}" is drawn without its distribution and picture, because ${holders.length} other lights have one: give fewer lights a pattern at a time.`,
      });
      return;
    }
    // Stage texels and snapshot off-layer with exclusive scratch per active
    // bind, and promote texture storage before acquiring a slot so a throwing
    // or reentrant texture.dispose listener cannot corrupt staged texels or
    // leave a slot occupied on failure.
    const borrowedStaging: boolean = !stagingBusy;
    const buffer: Uint16Array = borrowedStaging
      ? (staging ?? (staging = new Uint16Array(LAYER_SIZE)))
      : new Uint16Array(LAYER_SIZE);
    if (borrowedStaging) stagingBusy = true;
    try {
      fillLightPattern(buffer, pattern, reach);
      const nextSnapshot: IFilledSnapshot = captureSnapshot(pattern, reach, gap);
      ensureStorage();
      bound = boundByLight.get(light);
      if (bound === undefined) {
        const slot: number = holders.indexOf(null);
        if (slot < 0) {
          releaseForeignOrClone(light);
          setDrawFault(light, {
            code: FAULT,
            message: `The light "${light.name}" is drawn without its distribution and picture, because ${holders.length} other lights have one: give fewer lights a pattern at a time.`,
          });
          return;
        }
        releaseForeignOrClone(light);
        bound = hold(light, slot);
      }
      const target: Uint16Array = layer(bound.slot);
      target.set(buffer);
      bound.filled = nextSnapshot;
    } finally {
      if (borrowedStaging) stagingBusy = false;
    }
  }

  function dispose(): void {
    for (const bound of [...boundByLight.values()]) bound.release();
    staging = null;
    Object.defineProperty(texture, LIGHT_PATTERN_RETIRED_KEY, {
      value: true,
      configurable: true,
      writable: true,
      enumerable: false,
    });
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
    texture.clearLayerUpdates();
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

/** Immutable value snapshot of the inputs last successfully written to a slot. */
interface IFilledSnapshot {
  readonly reach: number;
  readonly distribution: null | {
    readonly polar: Samples;
    readonly azimuth: Samples | null;
    readonly shares: readonly Samples[];
    readonly gap: string | undefined;
  };
  readonly picture: null | {
    readonly halfAngle: number;
    readonly columns: number;
    readonly rgb: Float64Array | readonly IAutoMovieColor[];
  };
}

/** What a light with a pattern holds inside its owning store. */
interface IBound {
  readonly slot: number;
  readonly release: () => void;
  filled?: IFilledSnapshot;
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

type Samples = Float64Array | readonly number[];

// Frozen arrays can still have getters or inherit a missing element.
// Only borrow a table when every sample is an immutable own value.
function fixedTable<T>(table: readonly T[], fixed: (item: T) => boolean): boolean {
  if (!Array.isArray(table) || !Object.isFrozen(table)) return false;
  for (let i: number = 0; i < table.length; ++i) {
    const cell: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(table, i);
    if (cell === undefined || !("value" in cell) || !fixed(cell.value)) return false;
  }
  return true;
}

function fixedNumbers(table: readonly number[]): boolean {
  return fixedTable(table, (value: number): boolean => typeof value === "number");
}

function fixedColor(color: IAutoMovieColor): boolean {
  return Object.isFrozen(color) &&
    typeof Object.getOwnPropertyDescriptor(color, "r")?.value === "number" &&
    typeof Object.getOwnPropertyDescriptor(color, "g")?.value === "number" &&
    typeof Object.getOwnPropertyDescriptor(color, "b")?.value === "number";
}

function captureNumbers(values: readonly number[]): Samples {
  return fixedNumbers(values) ? values : Float64Array.from(values);
}

function captureDistribution(
  { polar, azimuth, shares }: IAutoMovieLightDistribution,
  gap: string | undefined,
): IFilledSnapshot["distribution"] {
  return {
    polar: captureNumbers(polar),
    azimuth: azimuth === undefined ? null : captureNumbers(azimuth),
    shares: fixedTable(shares, fixedNumbers) ? shares : shares.map(captureNumbers),
    gap,
  };
}

function captureSnapshot(
  { distribution, picture }: IAutoMovieLightPattern,
  reach: number,
  gap: string | undefined,
): IFilledSnapshot {
  return {
    reach,
    distribution:
      distribution === undefined
        ? null
        : captureDistribution(distribution, gap),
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

function packPictureRgb(picture: IAutoMovieLightPicture): Float64Array | readonly IAutoMovieColor[] {
  const { colors }: IAutoMovieLightPicture = picture;
  if (fixedTable(colors, fixedColor)) return colors;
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
    if (
      current.azimuth === undefined ||
      !sameNumbers(saved.azimuth, current.azimuth)
    )
      return false;
  }
  if (saved.shares === current.shares) return true;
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
    !Object.is(saved.columns, current.columns)
  )
    return false;
  if (saved.rgb === current.colors) return true;
  if (!(saved.rgb instanceof Float64Array)) {
    if (saved.rgb.length !== current.colors.length) return false;
    for (let i: number = 0; i < current.colors.length; ++i) {
      const a: IAutoMovieColor = saved.rgb[i]!;
      const b: IAutoMovieColor = current.colors[i]!;
      if (!Object.is(a.r, b.r) || !Object.is(a.g, b.g) || !Object.is(a.b, b.b)) return false;
    }
    return true;
  }
  if (saved.rgb.length !== current.colors.length * 3) return false;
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

function sameNumbers(a: Samples, b: readonly number[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) return false;
  return true;
}
