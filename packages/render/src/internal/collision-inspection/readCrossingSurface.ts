import { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";

import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionSurface } from "./ICollisionSurface";
import type { ICrossingRead } from "./ICrossingRead";
import type { IPosedSurface } from "./IPosedSurface";
import { POSED_CROSSING } from "./POSED_CROSSING";
import { readCrossingShape } from "./readCrossingShape";

/**
 * Read the drawn surface of a part as physics judges it, and keep it for its other pairs.
 *
 * A rigid surface is its shape under the matrix that was taken at collection, so its vertices
 * are placed in double precision and never rounded in the world. Another surface is posed by
 * its own reader. What the display adds to a place, such as the rounding of a graphics card, is
 * no error of the body and does not reach the judgement.
 */
export function readCrossingSurface(part: ICollisionPartSurface): ICrossingRead {
  return (part.crossing ??= make(part));
}

function make(part: ICollisionPartSurface): ICrossingRead {
  if (part.rigidSnapshot !== undefined && part.owns === undefined) {
    if (part.admit?.() === false) return { success: false, type: "budget" };
    const { topology, world } = part.rigidSnapshot;
    const e: readonly number[] = world.elements;
    return {
      success: true,
      surface: AutoMoviePhysicsSurfaceCrossing.place({
        shape: readCrossingShape(topology),
        frame: [0, 4, 8, 12].flatMap((at: number): number[] => [e[at]!, e[at + 1]!, e[at + 2]!]),
      }),
      joints: (): null => null,
      owned: null,
    };
  }
  const read: CollisionSurfaceRead = part.read();
  if (!read.success) return { success: false, type: read.type };
  const posed: IPosedSurface = read.surface;
  const place: IPosedSurface[typeof POSED_CROSSING] = posed[POSED_CROSSING];
  if (place === undefined) return { success: false, type: "incomplete" };
  let joints: ICrossingRead.IJoints | null | undefined;
  return {
    success: true,
    surface: place(),
    joints: (): ICrossingRead.IJoints | null =>
      (joints === undefined ? (joints = numberJoints(posed)) : joints),
    owned:
      part.owns === undefined
        ? null
        : Uint8Array.from(posed.values, (point): number => (part.owns!(point) ? 1 : 0)),
  };
}

function numberJoints({ values, label }: ICollisionSurface): ICrossingRead.IJoints | null {
  if (label === undefined) return null;
  const numbers: Map<string, number> = new Map();
  const labels: Int32Array = Int32Array.from(values, (_, vertex: number): number => {
    const joint: string | undefined = label(vertex);
    if (joint === undefined) return -1;
    if (!numbers.has(joint)) numbers.set(joint, numbers.size);
    return numbers.get(joint)!;
  });
  return { numbers, labels };
}
