import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieEffectRecipe,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IEffectParticleState } from "./IEffectParticleState";
import { effectValue } from "./effectValue";

/**
 * Bind one particle of a stream, to tell its rotation in any of its states, or `null` for one that
 * is turned by its velocity or to the camera.
 *
 * A tumbling particle starts at an even random attitude and turns at an even
 * random rate about an even random axis (Shoemake, "Uniform random rotations",
 * Graphics Gems III, 1992). Lying down, its face points up and it keeps a
 * random heading. What it draws stays the same for its whole life, so it is drawn once.
 */
export function turnEffectParticle(
  seed: number,
  index: number,
  turn: IAutoMovieEffectRecipe.IParticle["turn"],
): (
  state: Pick<IEffectParticleState, "age" | "settled">,
) => IAutoMovieQuaternion | null {
  const { writeSineCosine } = AutoMovieGeometryBinary64Operations;
  const tumble: IAutoMovieEffectRecipe.IParticleTumble | null =
    turn?.type === "tumble" ? turn : null;
  const trig: Float64Array = new Float64Array(2);
  let flight: ((age: number) => IAutoMovieQuaternion) | null = null;
  let rest: IAutoMovieQuaternion | null = null;
  return ({ age, settled }) => {
    if (settled) {
      rest ??= lie();
      return { ...rest };
    }
    if (tumble === null) return null;
    flight ??= fly(tumble);
    return flight(age);
  };

  function lie(): IAutoMovieQuaternion {
    const half: number = tumble === null
      ? 0
      : Math.PI * effectValue(seed, index, 0x68656164);
    writeSineCosine(half, trig, 0);
    const sin: number = trig[0]! * Math.SQRT1_2;
    const cos: number = trig[1]! * Math.SQRT1_2;
    return { x: -cos, y: sin, z: sin, w: cos };
  }

  function fly(
    { min, max }: IAutoMovieEffectRecipe.IParticleTumble,
  ): (age: number) => IAutoMovieQuaternion {
    const share: number = effectValue(seed, index, 0x61747431);
    const first: number = 2 * Math.PI * effectValue(seed, index, 0x61747432);
    const second: number = 2 * Math.PI * effectValue(seed, index, 0x61747433);
    const height: number = 2 * effectValue(seed, index, 0x61786973) - 1;
    const around: number = 2 * Math.PI * effectValue(seed, index, 0x61786972);
    const rate: number = min +
      (max -
      min) * effectValue(seed, index, 0x72617465);
    const flat: number = Math.sqrt(1 - height * height);
    writeSineCosine(around, trig, 0);
    const sin: number = trig[0]!;
    const cos: number = trig[1]!;
    const rootFirst: number = Math.sqrt(1 - share);
    writeSineCosine(first, trig, 0);
    const startX: number = rootFirst * trig[0]!;
    const startY: number = rootFirst * trig[1]!;
    const rootSecond: number = Math.sqrt(share);
    writeSineCosine(second, trig, 0);
    const start: IAutoMovieQuaternion = {
      x: startX,
      y: startY,
      z: rootSecond * trig[0]!,
      w: rootSecond * trig[1]!,
    };
    return (age) => {
      const angle: number = (rate * age) / 2;
      writeSineCosine(angle, trig, 0);
      const turned: number = trig[0]!;
      const wide: number = flat * turned;
      return AutoMovieGeometryQuaternion.multiply(
        {
          x: wide * cos,
          y: height * turned,
          z: wide * sin,
          w: trig[1]!,
        },
        start,
      );
    };
  }
}
