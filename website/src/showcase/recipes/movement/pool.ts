import { AutoMovieArchetypePoolEdge, AutoMovieArchetypePoolWater } from "@automovie/archetypes";
import { AutoMovieMotionForce } from "@automovie/motions";

import { type IProp, START, frame, place } from "../../catalog/stage";

export const SURFACE = frame("pool", "water");

export function pool(seed: number): readonly IProp[] {
  return [
    {
      model: AutoMovieArchetypePoolWater.create({ id: "pool", width: 8, length: 10 }, seed),
      fixed: true, start: place(0, 0, 0),
    },
    {
      model: AutoMovieArchetypePoolEdge.create({ ...AutoMovieArchetypePoolEdge.REFERENCE, id: "edge" }, seed),
      fixed: true, start: place(0, 0.1, -5),
    },
  ];
}

export function immerse(bodies: string[]) {
  return AutoMovieMotionForce.immerse({
    id: "water", from: START, lasts: null,
    fluid: {
      on: { bodies }, surface: SURFACE, bounded: true, density: 998, viscosity: 0.001,
      flow: { x: 0, y: 0, z: 0 },
    },
  });
}
