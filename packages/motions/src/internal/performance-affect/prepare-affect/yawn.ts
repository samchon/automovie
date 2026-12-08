import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";

/** A yawn peaks at two fifths of its length (Provine 1986, Ethology 72:109). */
export function yawn({ length }: IShape): readonly IPulse[] {
  return [
    {
      angles: [
        ["jaw", [25, 0, 0]],
        ["head", [-15, 0, 0]],
        ["chest", [-5, 0, 0]],
      ],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [length, 0],
      ],
    },
  ];
}
