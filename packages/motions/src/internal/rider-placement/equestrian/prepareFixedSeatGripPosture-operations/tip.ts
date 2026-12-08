import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClavicle } from "./IClavicle";

export function tip(arm: IClavicle, f: number, a: number): IAutoMovieVector3 {
  const x: number = arm.tip.x * Math.cos(f) + arm.tip.z * Math.sin(f);
  return {
    x: x * Math.cos(a),
    y: x * Math.sin(a),
    z: arm.tip.z * Math.cos(f) - arm.tip.x * Math.sin(f),
  };
}
