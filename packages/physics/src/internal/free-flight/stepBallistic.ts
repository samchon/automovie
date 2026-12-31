import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsBallistic } from "../../services/AutoMoviePhysicsBallistic";

/** Uniform acceleration changes the vertical component alone until the particle stops. */
export function stepBallistic(
  initial: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  travel: number,
  gravity: number,
  settledFloor?: number,
): AutoMoviePhysicsBallistic.IState {
  const { x, z } = velocity;
  const vertical: number = settledFloor === undefined ? velocity.y : 0;
  return {
    position: {
      x: initial.x + x * travel,
      y: settledFloor ?? initial.y + vertical * travel - 0.5 * gravity * (travel * travel),
      z: initial.z + z * travel,
    },
    velocity: settledFloor === undefined
      ? { x, y: vertical - gravity * travel, z }
      : { x: 0, y: 0, z: 0 },
  };
}
