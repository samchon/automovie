import type { ILooseLayer } from "./ILooseLayer";
import { prepareLayers } from "./prepareLayers";

/** List the depths of a pair, rising, at which the pressure of its layers stops growing as it did. */
export function listLevels(layers: readonly ILooseLayer[]): readonly number[] {
  return prepareLayers(layers).levels;
}
