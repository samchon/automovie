import type { ILooseLayer } from "./ILooseLayer";
import { prepareLayers } from "./prepareLayers";

/** List the depths of a pair, rising, at which the pressure of its layers stops growing as it did. */
export function listLevels(layers: readonly ILooseLayer[]): readonly number[] {
  const { pressures, reach } = prepareLayers(layers);
  const depths: readonly number[] = pressures.flatMap((pressure) =>
    [false, true].map((last) => {
      const [first, second] = reach(pressure, last);
      return first + second;
    }),
  );
  return [...new Set(depths)].filter((depth) => depth > 0).sort(
    (a, b) => a - b,
  );
}
