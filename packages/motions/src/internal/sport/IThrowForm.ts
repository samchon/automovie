import type { stretchedArm } from "./stretchedArm";

/** One way to throw with one hand, alike for every body and either hand. */
export interface IThrowForm {
  /**
   * The wind-up in order, each place with its event and the seconds that lead to it.
   * The last one is the farthest from the target, where the front foot of a stride lands.
   */
  readonly windup: readonly { readonly at: string; readonly seconds: number; readonly place: stretchedArm.IPlace }[];

  /** Where the hand opens. */
  readonly release: stretchedArm.IPlace;

  /** Seconds from the end of the wind-up to the release and from there to rest. */
  readonly deliver: number;
  readonly recover: number;

  /** How far the hand goes on along the flight, in lengths of the forearm. */
  readonly follow: number;

  /** Degrees above level the thing leaves at, when the author asks no other way. */
  readonly elevation: number;

  /** Degrees the shoulders turn back with the throwing arm, and past the front after the release. */
  readonly turn: readonly [back: number, through: number];

  /** The step of the other foot that belongs to the throw, in leg lengths of a thigh and a shank. */
  readonly stride?: number;
}
