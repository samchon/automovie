import type { IKey } from "./IKey";
import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";
import { NOTE } from "./NOTE";

/**
 * A train of laugh notes about 210 ms apart (Provine 1996, American Scientist
 * 84:38), each rising over 35 % of the interval, over a head held back. It
 * comes in over the first tenth and fades over the last third.
 */
export function laugh({ length }: IShape): readonly IPulse[] {
  const held: readonly IKey[] = [
    [0, 0],
    [0.1 * length, 1],
    [0.67 * length, 1],
    [length, 0],
  ];
  const notes: number = Math.floor(length / NOTE);
  return [
    { angles: [["head", [-5, 0, 0]]], keys: held },
    {
      angles: [
        ["chest", [3, 0, 0]],
        ["spine", [1.5, 0, 0]],
        ["leftShoulder", [0, 3, 0]],
        ["rightShoulder", [0, 3, 0]],
      ],
      keys: [
        ...Array.from({ length: notes }, (_: unknown, note: number): IKey[] => {
          const peak: number = (note + 0.35) * NOTE;
          return [
            [note * NOTE, 0],
            [
              peak,
              Math.min(
                1,
                peak / (0.1 * length),
                (length - peak) / (0.33 * length),
              ),
            ],
          ];
        }).flat(),
        [notes * NOTE, 0],
      ],
    },
  ];
}
