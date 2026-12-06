import type { IKey } from "./IKey";
import type { IPulse } from "./IPulse";
import type { IShape } from "./IShape";
import { COUGHS } from "./COUGHS";

/**
 * Three sharp trunk flexions half a second apart, the next two smaller by the
 * air each expels (53.2, 28.5 and 18.8 %, Harris and Lawson 1968).
 */
export function cough({ length }: IShape): readonly IPulse[] {
  const keys: readonly IKey[] = COUGHS.flatMap(
    (size: number, i: number): IKey[] => [
      [0.1 + 0.5 * i, 0],
      [0.22 + 0.5 * i, size],
    ],
  );
  return [
    {
      angles: [
        ["chest", [10, 0, 0]],
        ["spine", [4, 0, 0]],
        ["head", [8, 0, 0]],
      ],
      keys: [
        ...keys.filter(([time]: IKey): boolean => time < length),
        [length, 0],
      ],
    },
  ];
}
