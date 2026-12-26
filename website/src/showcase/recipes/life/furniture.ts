import { AutoMovieArchetypeSeat, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieMotionSeat } from "@automovie/motions";
import { type IProp, START, frame, place } from "../../catalog/stage";
import { body, offset } from "./performer";

export function chair(seed: number): IProp {
  return {
    model: AutoMovieArchetypeSeat.create({ id: "chair", kind: "dining", mass: 5 }, seed),
    fixed: true, start: place(0, 0, -0.4),
  };
}

export function sit(leans = 0) {
  // The seat frame is on the front edge. Land inside the pan.
  return AutoMovieMotionSeat.sit({
    id: "sit", body, from: START, on: offset(frame("chair", "seat"), 0, 0, -0.16),
    leans, seconds: 1.65,
  });
}

export function desk(seed: number): IProp {
  return {
    model: AutoMovieArchetypeTable.create({
      id: "desk", kind: "desk", height: 0.74, length: 1.1, depth: 0.62, mass: 28,
    }, seed),
    fixed: true, start: place(0, 0, 0.26, 180),
  };
}
