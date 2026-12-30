import type { IAutoMovieStagingBody } from "@automovie/interface";

import { ORIGIN } from "../../statement/ORIGIN";
import { gripBall } from "./gripBall";
import { rotatedBy } from "./rotatedBy";

/** A ball starting on the X axis and moving along Z. */
export function movingSphere(id: string, radius: number, x: number, speed: number): IAutoMovieStagingBody {
  return {
    ...gripBall(radius, id),
    start: {
      in: { type: "world" }, place: { position: { ...ORIGIN, x }, rotation: rotatedBy("y", 0) },
      velocity: { linear: { ...ORIGIN, z: speed } },
    },
  };
}
