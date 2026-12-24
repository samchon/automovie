/**
 * Tell which islands of a cloth have come to rest.
 *
 * An island sleeps once none of its particles has left a ball around where it was, for
 * half a second. The ball is as large as the way of a particle at the slowest speed that
 * counts as motion, so a cloth that swings through its turning point stays awake.
 *
 * @reference Jolt Physics 44fbfa7b3fa6 (MIT), `Physics/PhysicsSettings.h`:
 * `mTimeBeforeSleep` and `mPointVelocitySleepThreshold`, with `Body::UpdateSleepStateInternal`
 * and `MotionProperties::ResetSleepTestSpheres`: test points that stay within such balls.
 *
 * @param islands Island of each particle.
 */
export function prepareClothRest(islands: readonly number[]): {
  /** Take the positions after some more seconds. Return whether another island fell asleep. */
  observe: (positions: ArrayLike<number>, seconds: number) => boolean;
  /** Return whether the island was asleep. */
  wake: (island: number) => boolean;
  asleep: (island: number) => boolean;
  /** Whether the island has stayed where it was since the last observation. */
  calm: (island: number) => boolean;
} {
  const members: Map<number, number[]> = new Map();
  for (const [particle, island] of islands.entries()) {
    if (!members.has(island)) members.set(island, []);
    members.get(island)!.push(particle);
  }
  const places: Float64Array = new Float64Array(3 * islands.length).fill(
    Infinity,
  );
  const still: Map<number, number> = new Map();
  const sleeping: Set<number> = new Set();
  const reach: number = SPEED * PATIENCE;
  return {
    asleep: (island) => sleeping.has(island),
    calm: (island) => (still.get(island) ?? 0) > 0,
    wake: (island) => {
      still.set(island, 0);
      return sleeping.delete(island);
    },
    observe: (positions, seconds) => {
      let changed: boolean = false;
      for (const [island, particles] of members) {
        if (sleeping.has(island)) continue;
        const stays: boolean = particles.every((i) => Math.hypot(positions[3 * i]! - places[3 * i]!,
          positions[3 * i + 1]! - places[3 * i + 1]!, positions[3 * i + 2]! - places[3 * i + 2]!) <= reach);
        const time: number = stays ? (still.get(island) ?? 0) + seconds : 0;
        still.set(island, time);
        if (!stays)
          for (const i of particles)
          for (
          let k: number = 3 * i;
          k < 3 * i + 3;
          ++k
        )
          places[k] = positions[k]!;
        if (time < PATIENCE) continue;
        sleeping.add(island);
        changed = true;
      }
      return changed;
    },
  };
}

/** Speed below which a particle counts as still, in metres per second. */
const SPEED: number = 0.03;

/** Seconds of stillness before an island sleeps. */
const PATIENCE: number = 0.5;
