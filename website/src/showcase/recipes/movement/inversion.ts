import type { AutoMovieMotionPassage } from "@automovie/motions";

import { frame, place } from "../../catalog/stage";
import { MAT } from "./equipment";

/** A point on the mat. Keep the joint orientation free as the weight rolls over the contact. */
export function plant(
  part: string, x: number, z: number, from: string, to: string | null, sets: string | null,
): AutoMovieMotionPassage.ICourse.IContact {
  const at = { type: "held", value: 0 } as const;
  const free = { type: "open" } as const;
  return {
    a: { type: "offset", from: MAT, by: place(x, 0, z).place },
    b: frame("gymnast", part), from, to, sets,
    hold: { x: at, y: at, z: at, turnX: free, turnY: free, turnZ: free },
  };
}

export function pose(
  name: string, arrives: number, x: number, y: number, z: number, leans: number, tips: number,
  legs: readonly [number, number],
): AutoMovieMotionPassage.ICourse.IBeat {
  const spread = { distance: 0.035, angle: 5 };
  return {
    name, arrives, sets: null, turns: null, joints: [], free: [],
    root: {
      frame: frame("gymnast"), in: MAT, place: { x, y, z }, leans, tips, facing: 0, spread,
    },
    named: [
      { frame: frame("gymnast", "leftFoot"), in: MAT, place: { y: legs[0] }, spread },
      { frame: frame("gymnast", "rightFoot"), in: MAT, place: { y: legs[1] }, spread },
    ],
  };
}
