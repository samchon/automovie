export type SeatCue<Arrive extends "standing" | "seatContact"> =
  | "start"
  | "prepare"
  | "seatOff"
  | Arrive
  | "end";
