import type {
  IAutoMovieFluidEmitter,
  IAutoMovieFluidDrop,
  IAutoMovieFluidState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedFluidEmitter } from "./IPreparedFluidEmitter";
import { jitterFluidDropDirection } from "./jitterFluidDropDirection";

/** Append every living drop of one emitter in the order of their births. */
export function emitFluidDrops(
  emitter: IPreparedFluidEmitter,
  state: IAutoMovieFluidState,
  time: number,
  particles: IAutoMovieFluidDrop[],
): void {
  const { id, rate, lifetime, seed, spread, speed, size }: IAutoMovieFluidEmitter =
    emitter.declared;
  const nozzleY: number = emitter.bedY + state.depth[emitter.cell]!;
  // The rounded window of births approximates birth <= time < birth + lifetime.
  const oldest: number = Math.max(0, Math.floor((time - lifetime) * rate) + 1);
  // Counted, since adding one to an index beyond the safe integers may not advance it.
  const living: number = Math.floor(time * rate) - oldest + 1;
  for (let at: number = 0; at < living; ++at) {
    const index: number = oldest + at;
    const age: number = Math.max(0, time - index / rate);
    const direction: IAutoMovieVector3 = jitterFluidDropDirection(
      emitter.axis,
      seed,
      spread,
      index,
    );
    particles.push({
      emitter: id,
      index,
      position: {
        x: emitter.x + direction.x * speed * age,
        y:
          nozzleY +
          direction.y * speed * age -
          emitter.halfGravity * age * age,
        z: emitter.z + direction.z * speed * age,
      },
      size,
      ageRatio: age / lifetime,
    });
  }
}
