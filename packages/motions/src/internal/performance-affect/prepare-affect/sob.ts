import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";
import { plateau } from "./plateau";
import { train } from "./train";

/**
 * A forward-flexed trunk and head under a train of convulsive inspirations
 * (Gross, Fredrickson and Levenson 1994, Psychophysiology 31:460), closer
 * together as the amplitude grows.
 */
export function sob({ length, amplitude, random }: IShape): readonly IPulse[] {
  const density: number = Math.min(Math.max(amplitude, 0.5), 2);
  return [
    {
      angles: [
        ["chest", [6, 0, 0]],
        ["spine", [4, 0, 0]],
        ["head", [10, 0, 0]],
      ],
      keys: plateau(length, 0.08, 0.2),
    },
    {
      angles: [
        ["chest", [-4, 0, 0]],
        ["leftShoulder", [0, 6, 0]],
        ["rightShoulder", [0, 6, 0]],
      ],
      keys: train(random, length, 0.5 / density, 0.1, 0.25),
    },
  ];
}
