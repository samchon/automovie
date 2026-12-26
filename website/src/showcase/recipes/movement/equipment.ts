import { AutoMovieArchetypeExerciseMat, AutoMovieArchetypeSeat } from "@automovie/archetypes";

import { type IProp, frame, place } from "../../catalog/stage";

export const MAT_HEIGHT = 0.012;
export const MAT = frame("mat", "top");

/** Keep the feet and the hand or knee contacts on the same deck. */
export function mat(seed: number, x = 0, z = 0, length = 2.6, width = 1.1): IProp {
  return {
    model: AutoMovieArchetypeExerciseMat.create({
      id: "mat", length, width, thickness: MAT_HEIGHT, mass: 3.4, color: "#477785",
    }, seed),
    fixed: true,
    start: place(x, 0, z),
  };
}

export function chair(seed: number, z = -0.45): IProp {
  return {
    model: AutoMovieArchetypeSeat.create({ id: "chair", kind: "dining", mass: 5 }, seed),
    start: place(0, 0, z), fixed: true,
  };
}

/** The seat frame marks the front edge. Sit farther back on the pan. */
export const PAN = {
  type: "offset", from: frame("chair", "seat"), by: place(0, 0, -0.15).place,
} as const;
