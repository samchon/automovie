/** Instants of a seat transition, arriving at `Arrive`. */
export type SeatCue<Arrive extends "standing" | "seatContact"> =
  | "start"
  | "prepare"
  | "seatOff"
  | Arrive
  | "end";
