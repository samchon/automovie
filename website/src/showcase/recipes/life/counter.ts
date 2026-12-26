import { AutoMovieArchetypeTable } from "@automovie/archetypes";
import { type IProp, place } from "../../catalog/stage";

export function counter(seed: number): IProp {
  return {
    model: AutoMovieArchetypeTable.create({
      id: "counter", kind: "counter", height: 0.91, depth: 0.52, length: 1.35, mass: 58,
    }, seed),
    fixed: true, start: place(0, 0, 0.49, 180),
  };
}
