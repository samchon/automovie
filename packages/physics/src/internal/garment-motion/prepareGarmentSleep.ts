import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { labelClothIslands } from "../cloth-cut/labelClothIslands";
import { prepareClothRest } from "../cloth-cut/prepareClothRest";

/**
 * Let the pieces of a cloth that have come to rest sleep, and wake them when something near
 * them moves: a surface, another piece, or what holds them.
 *
 * @reference Jolt Physics 44fbfa7b3fa6 (MIT), `Physics/IslandBuilder.cpp` and
 * `PhysicsSystem::JobFindCollisions`: bodies that touch sleep and wake together. Here two
 * pieces that touch may sleep one after the other, since a piece that lies still moves
 * nothing.
 *
 * @param reach Metres within which two surfaces touch.
 */
export function prepareGarmentSleep(props: {
  topology: IAutoMovieGarmentTopology;
  fastened?: readonly string[];
  /** Triples of the vertices of all surfaces. */
  surfaces: readonly number[];
  reach: number;
}): {
  /**
   * Wake what the next step disturbs. Return whether that is anything.
   *
   * @param from Surface vertices at the beginning of the step.
   * @param to Surface vertices at its end.
   * @param moved Particles that something moves or lets go of, or that it takes hold of.
   */
  disturb: (step: {
    positions: Float64Array;
    velocities: Float64Array;
    from: Float64Array;
    to: Float64Array;
    moved: readonly number[];
    seconds: number;
  }) => boolean;
  /** Take the positions after a step. Return whether another piece fell asleep. */
  observe: (positions: Float64Array, seconds: number) => boolean;
  asleep: (particle: number) => boolean;
} {
  const { surfaces, reach } = props;
  const islands: readonly number[] = labelClothIslands(
    props.topology,
    props.fastened,
  );
  const rest = prepareClothRest(islands);
  const members: Map<number, number[]> = new Map();
  for (const [particle, island] of islands.entries()) {
    if (!members.has(island)) members.set(island, []);
    members.get(island)!.push(particle);
  }
  const bound = (
    vertices: Iterable<number>,
    rows: readonly Float64Array[],
    margin: number,
  ): Box => {
    const box: Box = [
      Infinity,
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
      -Infinity,
    ];
    for (const vertex of vertices)
      for (const row of rows)
        for (let axis: number = 0; axis < 3; ++axis) {
          box[axis] = Math.min(box[axis]!, row[3 * vertex + axis]! - margin);
          box[axis +
            3] =
            Math.max(box[axis + 3]!, row[3 * vertex + axis]! + margin);
        }
    return box;
  };
  const meets = (a: Box, b: Box): boolean => [0, 1, 2].every(
    (axis) => a[axis]! <= b[axis + 3]! && b[axis]! <= a[axis + 3]!,
  );

  return {
    asleep: (particle) => rest.asleep(islands[particle]!),
    observe: rest.observe,
    disturb: ({ positions, velocities, from, to, moved, seconds }) => {
      const sleeping: Map<number, Box> = new Map();
      for (const [island, particles] of members)
        if (rest.asleep(island))
          sleeping.set(island, bound(particles, [positions], reach));
      if (!sleeping.size) return false;
      const count: number = sleeping.size;
      const wake = (island: number): void => {
        rest.wake(island);
        sleeping.delete(island);
      };
      for (const particle of moved)
        if (sleeping.has(islands[particle]!)) wake(islands[particle]!);
      for (let i: number = 0; i < surfaces.length && sleeping.size; i += 3) {
        const face: readonly number[] = [surfaces[i]!, surfaces[i + 1]!, surfaces[i + 2]!];
        if (
          face.every((v) => from[3 * v] === to[3 * v] && from[3 * v + 1] === to[3 * v + 1] && from[3 * v + 2] === to[3 * v + 2])
        )
          continue;
        const box: Box = bound(face, [from, to], 0);
        for (const [island, own] of sleeping) if (meets(own, box)) wake(island);
      }
      for (let woken: boolean = true; woken && sleeping.size;) {
        woken = false;
        for (const [island, particles] of members) {
          if (rest.asleep(island) || rest.calm(island)) continue;
          let speed: number = 0;
          for (const i of particles)
            speed = Math.max(speed, Math.hypot(velocities[3 * i]!, velocities[3 * i + 1]!, velocities[3 * i + 2]!));
          const box: Box = bound(particles, [positions], speed * seconds);
          for (const [other, own] of sleeping) {
            if (!meets(own, box)) continue;
            wake(other);
            woken = true;
          }
        }
      }
      return sleeping.size < count;
    },
  };
}

/** Low corner, then high corner. */
type Box = [number, number, number, number, number, number];
