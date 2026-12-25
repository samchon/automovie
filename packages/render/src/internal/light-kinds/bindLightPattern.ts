import type {
  IAutoMovieLightDistribution,
  IAutoMovieLightPattern,
  IAutoMovieLightPicture,
} from "@automovie/interface";
import type * as THREE from "three";

import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { LIGHT_PATTERNS } from "./LIGHT_PATTERNS";
import { fillLightPattern } from "./fillLightPattern";

/**
 * Give a light of three.js the pattern it is declared with, or take it back.
 *
 * A pattern holds a slot of `LIGHT_PATTERNS` until the light loses it, is disposed or
 * is gone. Its map is written again only when the pattern or the reach has changed. A
 * light that finds no slot shines alike in every direction, with a fault on it.
 *
 * @param reach Half-angle that the light reaches, radians.
 */
export function bindLightPattern(
  light: THREE.PointLight | THREE.SpotLight,
  pattern: IAutoMovieLightPattern,
  reach: number,
): void {
  const { distribution, picture }: IAutoMovieLightPattern = pattern;
  let bound: IBound | undefined = BOUND.get(light);
  clearDrawFaults(light, FAULT);
  if (distribution === undefined && picture === undefined) {
    bound?.release();
    return;
  }
  if (bound === undefined) {
    const slot: number = LIGHT_PATTERNS.holders.findIndex(
      (one: WeakRef<THREE.Light> | null): boolean => one?.deref() === undefined,
    );
    if (slot < 0) {
      setDrawFault(light, {
        code: FAULT,
        message: `The light "${light.name}" is drawn without its distribution and picture, because ${LIGHT_PATTERNS.holders.length} other lights have one: give fewer lights a pattern at a time.`,
      });
      return;
    }
    bound = hold(light, slot);
  }
  if (
    bound.distribution === distribution &&
    bound.picture === picture &&
    bound.reach === reach
  )
    return;
  Object.assign(bound, { distribution, picture, reach });
  fillLightPattern(LIGHT_PATTERNS.layer(bound.slot), pattern, reach);
}

/** What a light with a pattern holds. */
interface IBound {
  readonly slot: number;
  readonly release: () => void;
  distribution?: IAutoMovieLightDistribution;
  picture?: IAutoMovieLightPicture;
  reach?: number;
}

const BOUND: WeakMap<THREE.Light, IBound> = new WeakMap();
const FAULT: string = "light-pattern";

/** Put a light into a free slot. */
function hold(light: THREE.PointLight | THREE.SpotLight, slot: number): IBound {
  const { dispose }: typeof light = light;
  const { decay }: typeof light = light;
  const bound: IBound = {
    slot,
    release: (): void => {
      BOUND.delete(light);
      LIGHT_PATTERNS.holders[slot] = null;
      light.matrixWorld = light.matrixWorld.clone();
      light.decay = decay;
      light.dispose = dispose;
    },
  };
  BOUND.set(light, bound);
  LIGHT_PATTERNS.holders[slot] = new WeakRef<THREE.Light>(light);
  light.matrixWorld = LIGHT_PATTERNS.places[slot]!.copy(light.matrixWorld);
  light.decay = decay + 4 * (slot + 1);
  light.dispose = (): void => {
    bound.release();
    light.dispose();
  };
  return bound;
}
