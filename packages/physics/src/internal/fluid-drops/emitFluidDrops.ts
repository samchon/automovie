import type {
  IAutoMovieFluidDrop,
  IAutoMovieFluidEmitter,
  IAutoMovieFluidState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedFluidEmitter } from "./IPreparedFluidEmitter";

/**
 * Append every living drop of one emitter in the order of their births.
 *
 * Each drop follows uniform-gravity ballistic projectile kinematics
 * `r(age) = r_0 + v_0 * age + (1/2) * g * age²` (Meriam & Kraige, *Engineering
 * Mechanics: Dynamics*, 8th ed., ch. 2), which rescales identically under
 * length and time unit changes.
 */
export function emitFluidDrops(
  emitter: IPreparedFluidEmitter,
  state: IAutoMovieFluidState,
  time: number,
  particles: IAutoMovieFluidDrop[],
  depthAt?: (cell: number, birthTime: number) => number,
): void {
  const { id, rate, lifetime, speed, size }: IAutoMovieFluidEmitter =
    emitter.declared;
  const fallbackOriginY: number = emitter.bedY + state.depth[emitter.cell]!;
  // The rounded window of births approximates birth <= time < birth + lifetime.
  const oldest: number = Math.max(0, Math.floor((time - lifetime) * rate) + 1);
  // Counted, since adding one to an index beyond the safe integers may not advance it.
  const living: number = Math.floor(time * rate) - oldest + 1;
  for (let at: number = 0; at < living; ++at) {
    const index: number = oldest + at;
    const birthTime: number = index / rate;
    const age: number = Math.max(0, time - birthTime);
    const originY: number =
      depthAt !== undefined
        ? emitter.bedY + depthAt(emitter.cell, birthTime)
        : fallbackOriginY;
    const direction: IAutoMovieVector3 = emitter.launch(index);
    particles.push({
      emitter: id,
      index,
      position: {
        x: emitter.x + direction.x * speed * age,
        y:
          originY +
          direction.y * speed * age -
          emitter.halfGravity * age * age,
        z: emitter.z + direction.z * speed * age,
      },
      size,
      ageRatio: age / lifetime,
    });
  }
}
