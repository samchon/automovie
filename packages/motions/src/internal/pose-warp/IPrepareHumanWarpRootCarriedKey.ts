import type { IPrepareHumanWarpRootCarriedSample as ICarriedSample } from "./IPrepareHumanWarpRootCarriedSample";

/** A key of the carried body. */
export interface IPrepareHumanWarpRootCarriedKey extends ICarriedSample {
  type: "stop" | "pass";
  time: number;
}
