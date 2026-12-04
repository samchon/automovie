import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import {
  HUMAN_PERFORMANCE_PROP_MATERIAL,
} from "../../perform/internal/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type {
  IHumanPerformancePropMaterialReader,
} from "../../perform/internal/IHumanPerformancePropMaterialReader";
import type {
  IHumanPerformancePropSnapshot,
} from "../../perform/internal/IHumanPerformancePropSnapshot";
import type {
  IHumanMaterialContactSnapshot,
} from "./IHumanMaterialContactSnapshot";

/* One opening sample shared by the material outline and its displayed frame. */
export function readHumanMaterialContactSnapshot(
  reader: IHumanPerformancePropMaterialReader,
  t: number,
): IHumanMaterialContactSnapshot {
  const placed: IHumanPerformancePropSnapshot | undefined =
    reader[HUMAN_PERFORMANCE_PROP_MATERIAL]?.snapshot(t);
  const sample: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
    placed ?? reader.snapshot?.(t);
  return {
    frame: sample?.frame ?? reader.frame(t),
    posed: sample?.posed,
    placed,
  };
}
