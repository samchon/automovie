import type { IClearanceReadout } from "./IClearanceReadout";

/** Create a record that knows nothing yet. */
export function createClearanceReadout(): IClearanceReadout {
  return {
    near: Infinity,
    far: Infinity,
    under: 0,
    over: 0,
    distance: Infinity,
    normal: { x: 1, y: 0, z: 0 },
    pointA: { x: 0, y: 0, z: 0 },
    pointB: { x: 0, y: 0, z: 0 },
    exhausted: false,
  };
}
