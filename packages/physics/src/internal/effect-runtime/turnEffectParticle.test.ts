import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieEffectRecipe,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { effectValue } from "./effectValue";
import { turnEffectParticle } from "./turnEffectParticle";

function referenceLie(
  seed: number,
  index: number,
  tumble: IAutoMovieEffectRecipe.IParticleTumble | null,
): IAutoMovieQuaternion {
  const half: number = tumble === null ? 0 : Math.PI * effectValue(seed, index, 0x68656164);
  const sin: number = AutoMovieGeometryMath.sin(half) * Math.SQRT1_2;
  const cos: number = AutoMovieGeometryMath.cos(half) * Math.SQRT1_2;
  return { x: -cos, y: sin, z: sin, w: cos };
}

function referenceFly(
  seed: number,
  index: number,
  tumble: IAutoMovieEffectRecipe.IParticleTumble,
  age: number,
): IAutoMovieQuaternion {
  const share: number = effectValue(seed, index, 0x61747431);
  const first: number = 2 * Math.PI * effectValue(seed, index, 0x61747432);
  const second: number = 2 * Math.PI * effectValue(seed, index, 0x61747433);
  const height: number = 2 * effectValue(seed, index, 0x61786973) - 1;
  const around: number = 2 * Math.PI * effectValue(seed, index, 0x61786972);
  const rate: number = tumble.min + (tumble.max - tumble.min) * effectValue(seed, index, 0x72617465);
  const flat: number = Math.sqrt(1 - height * height);
  const cos: number = AutoMovieGeometryMath.cos(around);
  const sin: number = AutoMovieGeometryMath.sin(around);
  const start: IAutoMovieQuaternion = {
    x: Math.sqrt(1 - share) * AutoMovieGeometryMath.sin(first),
    y: Math.sqrt(1 - share) * AutoMovieGeometryMath.cos(first),
    z: Math.sqrt(share) * AutoMovieGeometryMath.sin(second),
    w: Math.sqrt(share) * AutoMovieGeometryMath.cos(second),
  };
  const angle: number = (rate * age) / 2;
  const turned: number = AutoMovieGeometryMath.sin(angle);
  const wide: number = flat * turned;
  return AutoMovieGeometryQuaternion.multiply(
    {
      x: wide * cos,
      y: height * turned,
      z: wide * sin,
      w: AutoMovieGeometryMath.cos(angle),
    },
    start,
  );
}

describe("turnEffectParticle combined trig bit parity", (): void => {
  test("matches separate sin/cos evaluation bit-for-bit across flight and settled states", (): void => {
    const tumble: IAutoMovieEffectRecipe.IParticleTumble = {
      type: "tumble",
      min: 0.5,
      max: 4.25,
    };
    for (const seed of [1, 42, 0x5f3759df]) {
      for (const index of [0, 1, 7, 1024]) {
        const reader = turnEffectParticle(seed, index, tumble);
        for (const age of [0, 0.25, 1.7, 10]) {
          const actual = reader({ age, settled: false });
          const expected = referenceFly(seed, index, tumble, age);
          assert.ok(actual !== null);
          assert.ok(Object.is(actual.x, expected.x));
          assert.ok(Object.is(actual.y, expected.y));
          assert.ok(Object.is(actual.z, expected.z));
          assert.ok(Object.is(actual.w, expected.w));
        }
        const settled = reader({ age: 1.7, settled: true });
        const expectedSettled = referenceLie(seed, index, tumble);
        assert.ok(settled !== null);
        assert.ok(Object.is(settled.x, expectedSettled.x));
        assert.ok(Object.is(settled.y, expectedSettled.y));
        assert.ok(Object.is(settled.z, expectedSettled.z));
        assert.ok(Object.is(settled.w, expectedSettled.w));

        // Mutating the returned settled quaternion must not alter subsequent reads.
        settled.x = 99;
        const again = reader({ age: 2.5, settled: true });
        assert.ok(again !== null && Object.is(again.x, expectedSettled.x));

        const plain = turnEffectParticle(seed, index, undefined);
        assert.equal(plain({ age: 0.5, settled: false }), null);
        const plainSettled = plain({ age: 0.5, settled: true });
        const expectedPlain = referenceLie(seed, index, null);
        assert.ok(plainSettled !== null);
        assert.ok(Object.is(plainSettled.x, expectedPlain.x));
        assert.ok(Object.is(plainSettled.y, expectedPlain.y));
        assert.ok(Object.is(plainSettled.z, expectedPlain.z));
        assert.ok(Object.is(plainSettled.w, expectedPlain.w));
      }
    }
  });
});
