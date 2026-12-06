import type { IKey } from "./IKey";
import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";
import { plateau } from "./plateau";
import { train } from "./train";

/** A lowered head over a slow heave, with an occasional sniff. */
export function weep({ length, random }: IShape): readonly IPulse[] {
  const half: number = 1.25;
  const heaves: number = Math.floor(length / (2 * half));
  return [
    {
      angles: [
        ["head", [12, 0, 0]],
        ["chest", [4, 0, 0]],
      ],
      keys: plateau(length, 0.15, 0.2),
    },
    {
      angles: [
        ["leftShoulder", [0, 2, 0]],
        ["rightShoulder", [0, 2, 0]],
      ],
      keys: [
        ...Array.from({ length: heaves }, (_: unknown, i: number): IKey[] => [
          [2 * half * i, 0],
          [2 * half * i + half, 1],
        ]).flat(),
        [2 * half * heaves, 0],
      ],
    },
    {
      angles: [
        ["head", [-3, 0, 0]],
        ["leftShoulder", [0, 2, 0]],
        ["rightShoulder", [0, 2, 0]],
      ],
      keys: train(random, length, 3.5, 0.12, 0.3),
    },
  ];
}
