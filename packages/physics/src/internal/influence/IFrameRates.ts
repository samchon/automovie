import type { IRates } from "./IRates";

/** How far a frame goes over a time and how fast its rates of every order can be. */
export interface IFrameRates {
  /** Its origin, metres. */
  readonly place: IRates;

  /** Its rotation, by how much longer each rate of it can make a vector. Its own size is 1. */
  readonly turn: IRates;
}
