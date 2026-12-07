import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";

/**
 * A deep inhalation over the first two fifths, the shoulders raised, then an
 * exhalation that lets them fall below rest with the head, and a return.
 */
export function sigh({ length }: IShape): readonly IPulse[] {
  return [
    {
      angles: [
        ["leftShoulder", [0, 6, 0]],
        ["rightShoulder", [0, 6, 0]],
      ],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [0.85 * length, -1 / 3],
        [length, 0],
      ],
    },
    {
      angles: [["chest", [-4, 0, 0]]],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [length, 0],
      ],
    },
    {
      angles: [["head", [4, 0, 0]]],
      keys: [
        [0.4 * length, 0],
        [0.85 * length, 1],
        [length, 0],
      ],
    },
  ];
}
